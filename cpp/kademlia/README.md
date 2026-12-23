# C++20 Kademlia Decentralized DHT Node

Implements a 160-bit XOR-metric Kademlia P2P storage cluster in C++20 + OpenSSL (`libcrypto`) + POSIX UDP/TCP sockets.

## Build (Ubuntu / Linux with g++ 13+ and libssl-dev)
```bash
make
```

## Run a 3-Node Local Cluster
```bash
./kademlia_node --udp-port 7001 --http-port 7101 --data-dir ./data/node1
./kademlia_node --udp-port 7002 --http-port 7102 --bootstrap 127.0.0.1:7001 --data-dir ./data/node2
./kademlia_node --udp-port 7003 --http-port 7103 --bootstrap 127.0.0.1:7001 --data-dir ./data/node3
```

## Endpoints (on 127.0.0.1:http-port)
- `GET /status` — Node ID, peer count, stored keys count, tombstone count
- `PUT /kv/<key>` — Store binary/JSON value and replicate via UDP `STORE` to peers
- `GET /kv/<key>` — Fetch value locally or via UDP `FIND_VALUE` from peers
- `DELETE /kv/<key>` — Delete locally and propagate UDP `DELETE` tombstone to peers
