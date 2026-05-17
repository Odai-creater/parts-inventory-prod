# Parts Inventory Management Service (On-Premise)

A manufacturing parts inventory management service currently running on-premise across Toyota production plants.
This service will be migrated to AWS Lambda as part of the Devin demo.

## Overview

This service manages parts inventory across multiple Toyota production plants.
It tracks stock levels, flags low-stock parts for reordering, and handles inter-plant parts shipments.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Health check |
| POST | `/parts` | Register or update a part in inventory |
| GET | `/parts` | Get parts inventory (filter by plant or low stock) |
| POST | `/shipment` | Ship parts between plants |
| GET | `/shipments` | Get shipment history |

## Request Examples

### Register a part
```bash
curl -X POST http://localhost:3000/parts \
  -H "Content-Type: application/json" \
  -d '{
    "partCode": "TYT-ENG-M12",
    "partName": "Engine Bolt M12",
    "plantId": "PLANT-TAKAOKA",
    "stock": 500,
    "unit": "pcs",
    "reorderPoint": 100
  }'
```

### Get low stock parts at a plant
```bash
curl "http://localhost:3000/parts?plantId=PLANT-TAKAOKA&lowStock=true"
```

### Ship parts between plants
```bash
curl -X POST http://localhost:3000/shipment \
  -H "Content-Type: application/json" \
  -d '{
    "partCode": "TYT-ENG-M12",
    "fromPlantId": "PLANT-TAKAOKA",
    "toPlantId": "PLANT-TSUTSUMI",
    "quantity": 100
  }'
```

### Get shipment history
```bash
curl "http://localhost:3000/shipments?plantId=PLANT-TAKAOKA"
```

## Current Issues (On-Premise)

- Servers running 24/7 across all plants — high energy and maintenance cost
- No real-time visibility across plants — inventory data is siloed per location
- Cannot handle sudden spikes in shipment requests during emergency restocking
- Single point of failure — server outage means inventory data is inaccessible plant-wide
- Inventory data is lost on server restart (in-memory storage)
- Manual synchronization required between plant servers every shift

## Migration Goal

Migrate to AWS Lambda + DynamoDB to achieve:

- **Unified real-time visibility**: All plants share a single inventory view
- **Pay-per-use**: Zero cost during off-shift and holiday periods
- **Auto-scaling**: Instantly handles burst requests during emergency restocking events
- **Durability**: Parts data persisted in DynamoDB — never lost on restart
- **High availability**: 99.95% SLA across all plant locations
- **Zero ops burden**: No per-plant server management required
