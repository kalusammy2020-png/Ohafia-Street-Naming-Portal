const express = require('express');
const router = express.Router();
const StreetRecord = require('../models/StreetRecord');

function generateUin() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  const year = new Date().getFullYear();
  return `OH-OHF-${year}-${randomDigits}`;
}

async function createWithUniqueUin(data, attempts = 5) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await StreetRecord.create({ ...data, uin: data.uin || generateUin() });
    } catch (err) {
      const isUinDuplicate = err.code === 11000 && err.keyPattern && err.keyPattern.uin;
      if (!isUinDuplicate || data.uin) throw err;
    }
  }
  throw new Error('Could not generate a unique UIN');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/streets - Fetch all records or filter by search query ?q=
router.get('/', async (req, res) => {
  try {
    const searchTerm = (req.query.q || '').trim();
    const safe = escapeRegex(searchTerm);
    const queryFilter = searchTerm
      ? {
          $or: [
            { uin: new RegExp(safe, 'i') },
            { streetName: new RegExp(safe, 'i') },
            { applicantName: new RegExp(safe, 'i') },
            { community: new RegExp(safe, 'i') },
            { receiptNo: new RegExp(safe, 'i') },
          ],
        }
      : {};

    const records = await StreetRecord.find(queryFilter).sort({ createdAt: -1 });
    return res.status(200).json(records);
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to load street records',
      error: error.message,
    });
  }
});

// POST /api/streets - Create a new street record
router.post('/', async (req, res) => {
  try {
    const {
      uin,
      applicantName,
      phone,
      phoneNumber,
      streetName,
      description,
      community,
      ward,
      receiptNo,
      amountPaid,
      status,
      registeredDate,
      renewalDate,
    } = req.body;

    const record = await createWithUniqueUin({
      ...req.body,
      uin: uin && String(uin).trim(),
      applicantName,
      phone: phone || phoneNumber,
      phoneNumber: phoneNumber || phone,
      streetName,
      description:
        description || 'Official street registered under municipal ordinance.',
      community: community || ward || 'Ohafia LGA',
      ward,
      receiptNo,
      amountPaid: Number(amountPaid),
      status: status || 'Active',
      registeredDate,
      renewalDate,
    });

    return res.status(201).json(record);
  } catch (error) {
    return res.status(400).json({
      message: 'Failed to create street record',
      error: error.message,
    });
  }
});

// PATCH /api/streets/:id/status - Toggle or set status (Active / Pending Renewal / Overdue)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await StreetRecord.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Street record not found' });
    }

    return res.status(200).json(updated);
  } catch (error) {
    return res.status(400).json({
      message: 'Failed to update street status',
      error: error.message,
    });
  }
});

// PATCH /api/streets/:id/renew - Renew street record for 1 year
router.patch('/:id/renew', async (req, res) => {
  try {
    const { receiptNo, amountPaid } = req.body;

    const record = await StreetRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: 'Street record not found' });
    }

    const currentDue = record.renewalDate ? new Date(record.renewalDate) : null;
    const isValidFutureDate = currentDue && !Number.isNaN(currentDue.getTime()) && currentDue > new Date();
    const base = isValidFutureDate ? currentDue : new Date();
    base.setFullYear(base.getFullYear() + 1);

    record.status = 'Active';
    record.renewalDate = base.toISOString().slice(0, 10);
    if (receiptNo) record.receiptNo = String(receiptNo).trim();
    if (amountPaid !== undefined) record.amountPaid = Number(amountPaid);

    await record.save();
    return res.status(200).json(record);
  } catch (error) {
    return res.status(400).json({
      message: 'Failed to renew street record',
      error: error.message,
    });
  }
});

module.exports = router;