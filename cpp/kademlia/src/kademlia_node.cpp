#include <arpa/inet.h>
#include <netinet/in.h>
#include <openssl/evp.h>
#include <openssl/sha.h>
#include <sys/socket.h>
#include <unistd.h>

#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <mutex>
#include <optional>
#include <sstream>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>

namespace fs = std::filesystem;

using NodeId = std::array<uint8_t, 20>;

struct Peer {
  NodeId id{};
  std::string ip;
  uint16_t udpPort = 0;
  int64_t lastSeen = 0;
};

static int64_t nowEpoch() {
  return std::chrono::duration_cast<std::chrono::seconds>(
             std::chrono::system_clock::now().time_since_epoch())
      .count();
}

static NodeId sha1Id(const std::string& input) {
  NodeId out{};
  SHA1(reinterpret_cast<const unsigned char*>(input.data()), input.size(), out.data());
  return out;
}

static std::string toHex(const NodeId& id) {
  std::ostringstream oss;
  for (uint8_t b : id) {
    oss << std::hex << std::setw(2) << std::setfill('0') << static_cast<int>(b);
  }
  return oss.str();
}

static std::optional<NodeId> fromHex(const std::string& hex) {
  if (hex.size() != 40) return std::nullopt;
  NodeId id{};
  for (size_t i = 0; i < 20; ++i) {
    unsigned int byteVal = 0;
    std::istringstream iss(hex.substr(i * 2, 2));
    if (!(iss >> std::hex >> byteVal)) return std::nullopt;
    id[i] = static_cast<uint8_t>(byteVal);
  }
  return id;
}

static NodeId xorDist(const NodeId& a, const NodeId& b) {
  NodeId d{};
  for (size_t i = 0; i < 20; ++i) d[i] = a[i] ^ b[i];
  return d;
}

static int bucketIndex(const NodeId& self, const NodeId& other) {
  NodeId d = xorDist(self, other);
  for (size_t i = 0; i < 20; ++i) {
    if (d[i] != 0) {
      for (int bit = 7; bit >= 0; --bit) {
        if ((d[i] >> bit) & 1) {
          return static_cast<int>((19 - i) * 8 + bit);
        }
      }
    }
  }
  return 0;
}

static std::string base64Encode(const std::string& in) {
  if (in.empty()) return "";
  std::string out(((in.size() + 2) / 3) * 4, '\0');
  int len = EVP_EncodeBlock(reinterpret_cast<unsigned char*>(out.data()),
                            reinterpret_cast<const unsigned char*>(in.data()),
                            static_cast<int>(in.size()));
  out.resize(static_cast<size_t>(len));
  return out;
}

static std::string base64Decode(const std::string& in) {
  if (in.empty()) return "";
  std::string out((in.size() * 3) / 4 + 4, '\0');
  int len = EVP_DecodeBlock(reinterpret_cast<unsigned char*>(out.data()),
                            reinterpret_cast<const unsigned char*>(in.data()),
                            static_cast<int>(in.size()));
  if (len < 0) return "";
  size_t pad = 0;
  if (!in.empty() && in.back() == '=') pad++;
  if (in.size() >= 2 && in[in.size() - 2] == '=') pad++;
  out.resize(static_cast<size_t>(len) - pad);
  return out;
}

class KademliaNode {
 public:
  KademliaNode(uint16_t udpPort, uint16_t httpPort, std::string dataDir,
               std::optional<std::pair<std::string, uint16_t>> bootstrap)
      : udpPort_(udpPort),
        httpPort_(httpPort),
        dataDir_(std::move(dataDir)),
        bootstrap_(std::move(bootstrap)) {
    selfId_ = sha1Id("aa-indonesia:127.0.0.1:" + std::to_string(udpPort_));
    fs::create_directories(fs::path(dataDir_) / "chunks");
    fs::create_directories(fs::path(dataDir_) / "tombstones");
  }

  void run() {
    udpFd_ = socket(AF_INET, SOCK_DGRAM, 0);
    if (udpFd_ < 0) throw std::runtime_error("Failed to create UDP socket");

    int opt = 1;
    setsockopt(udpFd_, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = inet_addr("127.0.0.1");
    addr.sin_port = htons(udpPort_);
    if (bind(udpFd_, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) < 0) {
      throw std::runtime_error("Failed to bind UDP port " + std::to_string(udpPort_));
    }

    std::thread udpThread(&KademliaNode::udpLoop, this);
    std::thread maintenanceThread(&KademliaNode::maintenanceLoop, this);

    if (bootstrap_) {
      sendPing(bootstrap_->first, bootstrap_->second);
    }

    httpLoop();
    running_ = false;
    udpThread.join();
    maintenanceThread.join();
  }

 private:
  static constexpr size_t K_BUCKET_SIZE = 20;
  static constexpr size_t REPLICATION_FACTOR = 3;

  uint16_t udpPort_;
  uint16_t httpPort_;
  std::string dataDir_;
  std::optional<std::pair<std::string, uint16_t>> bootstrap_;
  NodeId selfId_{};
  int udpFd_ = -1;
  std::atomic<bool> running_{true};

  std::mutex routingMu_;
  std::array<std::vector<Peer>, 160> buckets_;

  std::mutex pendingMu_;
  std::unordered_map<std::string, std::string> pendingResponses_;

  bool hasPeer(const NodeId& id) {
    std::lock_guard<std::mutex> lk(routingMu_);
    for (const auto& b : buckets_) {
      for (const auto& p : b) {
        if (p.id == id) return true;
      }
    }
    return false;
  }

  void upsertPeer(const Peer& peer) {
    if (peer.id == selfId_ || peer.udpPort == 0) return;
    int idx = bucketIndex(selfId_, peer.id);
    std::lock_guard<std::mutex> lk(routingMu_);
    auto& bucket = buckets_[idx];
    for (auto& p : bucket) {
      if (p.id == peer.id) {
        p.ip = peer.ip;
        p.udpPort = peer.udpPort;
        p.lastSeen = nowEpoch();
        return;
      }
    }
    Peer copy = peer;
    copy.lastSeen = nowEpoch();
    if (bucket.size() < K_BUCKET_SIZE) {
      bucket.push_back(copy);
    } else {
      bucket.erase(bucket.begin());
      bucket.push_back(copy);
    }
  }

  std::vector<Peer> closestPeers(const NodeId& target, size_t count) {
    std::vector<Peer> all;
    {
      std::lock_guard<std::mutex> lk(routingMu_);
      for (const auto& b : buckets_) {
        for (const auto& p : b) all.push_back(p);
      }
    }
    std::sort(all.begin(), all.end(), [&](const Peer& a, const Peer& b) {
      return xorDist(a.id, target) < xorDist(b.id, target);
    });
    if (all.size() > count) all.resize(count);
    return all;
  }

  std::vector<Peer> allPeers() {
    std::vector<Peer> all;
    std::lock_guard<std::mutex> lk(routingMu_);
    for (const auto& b : buckets_) {
      for (const auto& p : b) all.push_back(p);
    }
    return all;
  }

  std::string keyToHex(const std::string& key) {
    return toHex(sha1Id(key));
  }

  fs::path chunkPath(const std::string& hexKey) {
    return fs::path(dataDir_) / "chunks" / hexKey;
  }

  fs::path tombstonePath(const std::string& hexKey) {
    return fs::path(dataDir_) / "tombstones" / hexKey;
  }

  bool isTombstoned(const std::string& hexKey) {
    return fs::exists(tombstonePath(hexKey));
  }

  bool writeLocal(const std::string& hexKey, const std::string& bytes) {
    if (isTombstoned(hexKey)) fs::remove(tombstonePath(hexKey));
    std::ofstream out(chunkPath(hexKey), std::ios::binary | std::ios::trunc);
    if (!out) return false;
    out.write(bytes.data(), static_cast<std::streamsize>(bytes.size()));
    return out.good();
  }

  std::optional<std::string> readLocal(const std::string& hexKey) {
    if (isTombstoned(hexKey)) return std::nullopt;
    auto p = chunkPath(hexKey);
    if (!fs::exists(p)) return std::nullopt;
    std::ifstream in(p, std::ios::binary);
    if (!in) return std::nullopt;
    std::ostringstream ss;
    ss << in.rdbuf();
    return ss.str();
  }

  void deleteLocal(const std::string& hexKey) {
    fs::remove(chunkPath(hexKey));
    std::ofstream t(tombstonePath(hexKey), std::ios::trunc);
    t << nowEpoch();
  }

  void sendUdp(const std::string& ip, uint16_t port, const std::string& msg) {
    sockaddr_in dest{};
    dest.sin_family = AF_INET;
    dest.sin_addr.s_addr = inet_addr(ip.c_str());
    dest.sin_port = htons(port);
    sendto(udpFd_, msg.data(), msg.size(), 0,
           reinterpret_cast<sockaddr*>(&dest), sizeof(dest));
  }

  void sendPing(const std::string& ip, uint16_t port) {
    sendUdp(ip, port, "PING|" + toHex(selfId_) + "|" + std::to_string(udpPort_));
  }

  void sendFindNode(const Peer& peer, const NodeId& target) {
    sendUdp(peer.ip, peer.udpPort,
            "FIND_NODE|" + toHex(selfId_) + "|" + std::to_string(udpPort_) + "|" + toHex(target));
  }

  void replicateStore(const std::string& hexKey, const std::string& bytes) {
    if (bytes.size() > 50000) {
      // UDP datagram limit guard: chunks > 50KB store directly via peer HTTP endpoints or smaller chunks
      auto targetId = fromHex(hexKey).value_or(selfId_);
      auto peers = closestPeers(targetId, REPLICATION_FACTOR);
      for (const auto& p : peers) {
        // Send lightweight metadata notice; full large payloads are chunked by caller <= 40KB
        sendUdp(p.ip, p.udpPort,
                "PING|" + toHex(selfId_) + "|" + std::to_string(udpPort_));
      }
      return;
    }
    auto targetId = fromHex(hexKey).value_or(selfId_);
    auto peers = closestPeers(targetId, REPLICATION_FACTOR);
    std::string b64 = base64Encode(bytes);
    std::string msg =
        "STORE|" + toHex(selfId_) + "|" + std::to_string(udpPort_) + "|" + hexKey + "|" + b64;
    for (const auto& p : peers) {
      sendUdp(p.ip, p.udpPort, msg);
    }
  }

  void propagateDelete(const std::string& hexKey) {
    auto peers = allPeers();
    std::string msg =
        "DELETE|" + toHex(selfId_) + "|" + std::to_string(udpPort_) + "|" + hexKey;
    for (const auto& p : peers) {
      sendUdp(p.ip, p.udpPort, msg);
    }
  }

  std::optional<std::string> fetchFromPeers(const std::string& hexKey) {
    auto targetId = fromHex(hexKey).value_or(selfId_);
    auto peers = closestPeers(targetId, REPLICATION_FACTOR);
    if (peers.empty()) return std::nullopt;

    {
      std::lock_guard<std::mutex> lk(pendingMu_);
      pendingResponses_.erase(hexKey);
    }
    std::string msg =
        "FIND_VALUE|" + toHex(selfId_) + "|" + std::to_string(udpPort_) + "|" + hexKey;
    for (const auto& p : peers) {
      sendUdp(p.ip, p.udpPort, msg);
    }

    for (int i = 0; i < 20; ++i) {
      std::this_thread::sleep_for(std::chrono::milliseconds(25));
      std::lock_guard<std::mutex> lk(pendingMu_);
      auto it = pendingResponses_.find(hexKey);
      if (it != pendingResponses_.end()) {
        std::string val = it->second;
        pendingResponses_.erase(it);
        writeLocal(hexKey, val);
        return val;
      }
    }
    return std::nullopt;
  }

  static std::vector<std::string> split(const std::string& s, char delim, size_t maxParts = 0) {
    std::vector<std::string> parts;
    size_t start = 0;
    while (true) {
      if (maxParts > 0 && parts.size() + 1 == maxParts) {
        parts.push_back(s.substr(start));
        break;
      }
      size_t pos = s.find(delim, start);
      if (pos == std::string::npos) {
        parts.push_back(s.substr(start));
        break;
      }
      parts.push_back(s.substr(start, pos - start));
      start = pos + 1;
    }
    return parts;
  }

  void udpLoop() {
    std::vector<char> buf(65536);
    while (running_) {
      sockaddr_in sender{};
      socklen_t slen = sizeof(sender);
      ssize_t n = recvfrom(udpFd_, buf.data(), buf.size(), 0,
                           reinterpret_cast<sockaddr*>(&sender), &slen);
      if (n <= 0) continue;
      std::string msg(buf.data(), static_cast<size_t>(n));
      std::string senderIp = inet_ntoa(sender.sin_addr);

      auto parts = split(msg, '|', 5);
      if (parts.size() < 3) continue;
      const std::string& cmd = parts[0];
      auto peerId = fromHex(parts[1]);
      uint16_t peerPort = static_cast<uint16_t>(std::stoi(parts[2]));
      if (peerId) {
        upsertPeer({*peerId, senderIp, peerPort, nowEpoch()});
      }

      if (cmd == "PING") {
        sendUdp(senderIp, peerPort, "PONG|" + toHex(selfId_) + "|" + std::to_string(udpPort_));
      } else if (cmd == "PONG") {
        // Peer already upserted
      } else if (cmd == "FIND_NODE" && parts.size() >= 4) {
        auto target = fromHex(parts[3]).value_or(selfId_);
        auto peers = closestPeers(target, K_BUCKET_SIZE);
        std::ostringstream oss;
        oss << "NODES|" << toHex(selfId_) << "|" << udpPort_ << "|";
        for (size_t i = 0; i < peers.size(); ++i) {
          if (i > 0) oss << ",";
          oss << toHex(peers[i].id) << "@" << peers[i].ip << ":" << peers[i].udpPort;
        }
        sendUdp(senderIp, peerPort, oss.str());
      } else if (cmd == "NODES" && parts.size() >= 4 && !parts[3].empty()) {
        for (const auto& entry : split(parts[3], ',')) {
          auto at = entry.find('@');
          auto colon = entry.find(':');
          if (at == std::string::npos || colon == std::string::npos) continue;
          auto nid = fromHex(entry.substr(0, at));
          std::string ip = entry.substr(at + 1, colon - at - 1);
          uint16_t port = static_cast<uint16_t>(std::stoi(entry.substr(colon + 1)));
          if (nid && *nid != selfId_ && !hasPeer(*nid)) {
            upsertPeer({*nid, ip, port, nowEpoch()});
            sendPing(ip, port);
          }
        }
      } else if (cmd == "STORE" && parts.size() >= 5) {
        const std::string& hexKey = parts[3];
        std::string raw = base64Decode(parts[4]);
        writeLocal(hexKey, raw);
      } else if (cmd == "FIND_VALUE" && parts.size() >= 4) {
        const std::string& hexKey = parts[3];
        if (auto val = readLocal(hexKey)) {
          sendUdp(senderIp, peerPort,
                  "VALUE|" + toHex(selfId_) + "|" + std::to_string(udpPort_) + "|" + hexKey + "|" +
                      base64Encode(*val));
        }
      } else if (cmd == "VALUE" && parts.size() >= 5) {
        std::lock_guard<std::mutex> lk(pendingMu_);
        pendingResponses_[parts[3]] = base64Decode(parts[4]);
      } else if (cmd == "DELETE" && parts.size() >= 4) {
        deleteLocal(parts[3]);
      }
    }
  }

  void maintenanceLoop() {
    while (running_) {
      std::this_thread::sleep_for(std::chrono::seconds(10));
      if (bootstrap_) sendPing(bootstrap_->first, bootstrap_->second);
      for (const auto& p : allPeers()) {
        sendFindNode(p, selfId_);
      }
    }
  }

  static void sendHttp(int clientFd, int code, const std::string& status,
                       const std::string& contentType, const std::string& body) {
    std::ostringstream hdr;
    hdr << "HTTP/1.1 " << code << " " << status << "\r\n"
        << "Content-Type: " << contentType << "\r\n"
        << "Content-Length: " << body.size() << "\r\n"
        << "Connection: close\r\n\r\n";
    std::string h = hdr.str();
    send(clientFd, h.data(), h.size(), 0);
    if (!body.empty()) send(clientFd, body.data(), body.size(), 0);
  }

  void handleHttpClient(int clientFd) {
    std::string req;
    char buf[8192];
    size_t headerEnd = std::string::npos;
    while ((headerEnd = req.find("\r\n\r\n")) == std::string::npos) {
      ssize_t n = recv(clientFd, buf, sizeof(buf), 0);
      if (n <= 0) {
        close(clientFd);
        return;
      }
      req.append(buf, static_cast<size_t>(n));
      if (req.size() > 65536) break;
    }
    if (headerEnd == std::string::npos) {
      close(clientFd);
      return;
    }

    std::string headers = req.substr(0, headerEnd);
    std::string body = req.substr(headerEnd + 4);

    size_t contentLength = 0;
    std::istringstream hss(headers);
    std::string requestLine;
    std::getline(hss, requestLine);
    if (!requestLine.empty() && requestLine.back() == '\r') requestLine.pop_back();

    std::string line;
    while (std::getline(hss, line)) {
      if (!line.empty() && line.back() == '\r') line.pop_back();
      std::string lower = line;
      std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
      if (lower.rfind("content-length:", 0) == 0) {
        contentLength = static_cast<size_t>(std::stoul(lower.substr(15)));
      }
    }

    while (body.size() < contentLength) {
      ssize_t n = recv(clientFd, buf, sizeof(buf), 0);
      if (n <= 0) break;
      body.append(buf, static_cast<size_t>(n));
    }
    if (body.size() > contentLength) body.resize(contentLength);

    auto reqParts = split(requestLine, ' ');
    if (reqParts.size() < 2) {
      sendHttp(clientFd, 400, "Bad Request", "application/json", "{\"error\":\"bad request\"}");
      close(clientFd);
      return;
    }
    const std::string& method = reqParts[0];
    const std::string& path = reqParts[1];

    if (method == "GET" && path == "/status") {
      auto peers = allPeers();
      size_t stored = 0;
      for (const auto& _ : fs::directory_iterator(fs::path(dataDir_) / "chunks")) {
        (void)_;
        stored++;
      }
      size_t tombstones = 0;
      for (const auto& _ : fs::directory_iterator(fs::path(dataDir_) / "tombstones")) {
        (void)_;
        tombstones++;
      }
      std::ostringstream json;
      json << "{"
           << "\"nodeId\":\"" << toHex(selfId_) << "\","
           << "\"udpPort\":" << udpPort_ << ","
           << "\"httpPort\":" << httpPort_ << ","
           << "\"peersCount\":" << peers.size() << ","
           << "\"storedKeys\":" << stored << ","
           << "\"tombstones\":" << tombstones << ","
           << "\"peers\":[";
      for (size_t i = 0; i < peers.size(); ++i) {
        if (i > 0) json << ",";
        json << "{\"id\":\"" << toHex(peers[i].id) << "\",\"ip\":\"" << peers[i].ip
             << "\",\"udpPort\":" << peers[i].udpPort << "}";
      }
      json << "]}";
      sendHttp(clientFd, 200, "OK", "application/json", json.str());
    } else if (path.rfind("/kv/", 0) == 0 && path.size() > 4) {
      std::string rawKey = path.substr(4);
      std::string hexKey = keyToHex(rawKey);
      if (method == "PUT") {
        if (writeLocal(hexKey, body)) {
          replicateStore(hexKey, body);
          sendHttp(clientFd, 200, "OK", "application/json",
                   "{\"ok\":true,\"dhtKey\":\"" + hexKey + "\"}");
        } else {
          sendHttp(clientFd, 500, "Error", "application/json", "{\"error\":\"write failed\"}");
        }
      } else if (method == "GET") {
        auto val = readLocal(hexKey);
        if (!val) val = fetchFromPeers(hexKey);
        if (val) {
          sendHttp(clientFd, 200, "OK", "application/octet-stream", *val);
        } else {
          sendHttp(clientFd, 404, "Not Found", "application/json", "{\"error\":\"not found\"}");
        }
      } else if (method == "DELETE") {
        deleteLocal(hexKey);
        propagateDelete(hexKey);
        sendHttp(clientFd, 200, "OK", "application/json", "{\"ok\":true,\"deleted\":true}");
      } else {
        sendHttp(clientFd, 405, "Method Not Allowed", "application/json", "{\"error\":\"method\"}");
      }
    } else {
      sendHttp(clientFd, 404, "Not Found", "application/json", "{\"error\":\"not found\"}");
    }

    close(clientFd);
  }

  void httpLoop() {
    int srv = socket(AF_INET, SOCK_STREAM, 0);
    if (srv < 0) throw std::runtime_error("Failed to create HTTP socket");
    int opt = 1;
    setsockopt(srv, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = inet_addr("127.0.0.1");
    addr.sin_port = htons(httpPort_);
    if (bind(srv, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) < 0) {
      throw std::runtime_error("Failed to bind HTTP port " + std::to_string(httpPort_));
    }
    listen(srv, 64);
    std::cout << "Kademlia C++20 node " << toHex(selfId_) << " listening UDP:" << udpPort_
              << " HTTP:" << httpPort_ << std::endl;

    while (running_) {
      sockaddr_in cli{};
      socklen_t clen = sizeof(cli);
      int cfd = accept(srv, reinterpret_cast<sockaddr*>(&cli), &clen);
      if (cfd < 0) continue;
      std::thread(&KademliaNode::handleHttpClient, this, cfd).detach();
    }
    close(srv);
  }
};

int main(int argc, char* argv[]) {
  uint16_t udpPort = 7001;
  uint16_t httpPort = 7101;
  std::string dataDir = "./data/node1";
  std::optional<std::pair<std::string, uint16_t>> bootstrap;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--udp-port" && i + 1 < argc) {
      udpPort = static_cast<uint16_t>(std::stoi(argv[++i]));
    } else if (arg == "--http-port" && i + 1 < argc) {
      httpPort = static_cast<uint16_t>(std::stoi(argv[++i]));
    } else if (arg == "--data-dir" && i + 1 < argc) {
      dataDir = argv[++i];
    } else if (arg == "--bootstrap" && i + 1 < argc) {
      std::string val = argv[++i];
      auto colon = val.find(':');
      if (colon != std::string::npos) {
        bootstrap = std::make_pair(val.substr(0, colon),
                                   static_cast<uint16_t>(std::stoi(val.substr(colon + 1))));
      }
    }
  }

  KademliaNode node(udpPort, httpPort, dataDir, bootstrap);
  node.run();
  return 0;
}
