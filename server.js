const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// In-memory parts store (on-premise style)
const partsInventory = [];
const shipmentLog = [];

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Parts Inventory Management Service is running (on-premise)',
    version: '1.0.0'
  });
});

// Register or update a part
// Expected body: { partCode, partName, plantId, stock, unit, reorderPoint }
app.post('/parts', (req, res) => {
  const { partCode, partName, plantId, stock, unit, reorderPoint } = req.body;

  if (!partCode || !partName || !plantId || stock === undefined) {
    return res.status(400).json({
      error: 'partCode, partName, plantId, and stock are required'
    });
  }

  const existing = partsInventory.find(p => p.partCode === partCode && p.plantId === plantId);

  if (existing) {
    existing.stock = stock;
    existing.updatedAt = new Date().toISOString();
    existing.isLowStock = stock <= (existing.reorderPoint || 0);
    return res.json({ success: true, action: 'updated', part: existing });
  }

  const part = {
    id: partsInventory.length + 1,
    partCode,
    partName,
    plantId,
    stock,
    unit: unit || 'pcs',
    reorderPoint: reorderPoint || 0,
    isLowStock: stock <= (reorderPoint || 0),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  partsInventory.push(part);
  console.log(`[PARTS] Registered: ${partName} (${partCode}) at ${plantId} — stock: ${stock}`);

  res.json({ success: true, action: 'created', part });
});

// Get parts inventory (filter by plantId or lowStock)
app.get('/parts', (req, res) => {
  const { plantId, lowStock } = req.query;

  let results = [...partsInventory];

  if (plantId) {
    results = results.filter(p => p.plantId === plantId);
  }
  if (lowStock === 'true') {
    results = results.filter(p => p.isLowStock);
  }

  res.json({ total: results.length, parts: results });
});

// Ship parts between plants
// Expected body: { partCode, fromPlantId, toPlantId, quantity }
app.post('/shipment', (req, res) => {
  const { partCode, fromPlantId, toPlantId, quantity } = req.body;

  if (!partCode || !fromPlantId || !toPlantId || !quantity) {
    return res.status(400).json({
      error: 'partCode, fromPlantId, toPlantId, and quantity are required'
    });
  }

  const source = partsInventory.find(p => p.partCode === partCode && p.plantId === fromPlantId);

  if (!source) {
    return res.status(404).json({ error: `Part ${partCode} not found at ${fromPlantId}` });
  }

  if (source.stock < quantity) {
    return res.status(400).json({
      error: `Insufficient stock. Available: ${source.stock}, Requested: ${quantity}`
    });
  }

  // Deduct from source plant
  source.stock -= quantity;
  source.isLowStock = source.stock <= source.reorderPoint;
  source.updatedAt = new Date().toISOString();

  // Add to destination plant
  let destination = partsInventory.find(p => p.partCode === partCode && p.plantId === toPlantId);
  if (destination) {
    destination.stock += quantity;
    destination.isLowStock = destination.stock <= destination.reorderPoint;
    destination.updatedAt = new Date().toISOString();
  } else {
    destination = {
      id: partsInventory.length + 1,
      partCode,
      partName: source.partName,
      plantId: toPlantId,
      stock: quantity,
      unit: source.unit,
      reorderPoint: source.reorderPoint,
      isLowStock: quantity <= source.reorderPoint,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    partsInventory.push(destination);
  }

  const shipment = {
    id: shipmentLog.length + 1,
    partCode,
    partName: source.partName,
    fromPlantId,
    toPlantId,
    quantity,
    shippedAt: new Date().toISOString(),
  };

  shipmentLog.push(shipment);
  console.log(`[SHIPMENT] ${source.partName} x${quantity} from ${fromPlantId} to ${toPlantId}`);

  res.json({ success: true, shipment, source, destination });
});

// Get shipment history
app.get('/shipments', (req, res) => {
  const { partCode, plantId } = req.query;

  let results = [...shipmentLog];

  if (partCode) results = results.filter(s => s.partCode === partCode);
  if (plantId) results = results.filter(s => s.fromPlantId === plantId || s.toPlantId === plantId);

  res.json({ total: results.length, shipments: results });
});

// Start server (on-premise style - always running)
app.listen(PORT, () => {
  console.log(`Parts Inventory Management Service running on port ${PORT}`);
});

module.exports = app;
