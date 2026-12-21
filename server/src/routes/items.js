const express = require('express');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const { categories } = require('../models/Item');
const requireAuth = require('../middleware/requireAuth');
const uploadItemImage = require('../middleware/itemImageUpload');
const uploadImage = require('../services/imageStorage');

const router = express.Router();
const itemTypes = ['LOST', 'FOUND'];
const itemStatuses = ['OPEN', 'CLAIMED', 'RESOLVED', 'ARCHIVED'];
const maximumRadiusMeters = 50000;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDecimal(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (typeof value !== 'string' || !/^-?(?:\d+\.?\d*|\.\d+)$/.test(value.trim())) {
    return NaN;
  }
  return Number(value);
}

function parseCoordinates(query) {
  const hasLatitude = query.lat !== undefined;
  const hasLongitude = query.lng !== undefined;
  if (hasLatitude !== hasLongitude) {
    return { error: 'Both lat and lng are required for location filtering' };
  }
  if (!hasLatitude) {
    return {};
  }

  const latitude = parseDecimal(query.lat);
  const longitude = parseDecimal(query.lng);
  if (
    !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    !Number.isFinite(longitude) || longitude < -180 || longitude > 180
  ) {
    return { error: 'lat or lng is outside its valid range' };
  }

  const distance = query.dist === undefined ? 500 : parseDecimal(query.dist);
  if (!Number.isFinite(distance) || distance <= 0 || distance > maximumRadiusMeters) {
    return { error: `dist must be greater than 0 and no more than ${maximumRadiusMeters} meters` };
  }
  return { latitude, longitude, distance };
}

function isValidString(value, maximumLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maximumLength;
}

function serializeItem(item) {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    description: item.description,
    category: item.category,
    imageUrl: item.imageUrl,
    landmark: item.landmark,
    location: item.location,
    status: item.status,
    postedBy: item.postedBy && {
      id: item.postedBy.id || item.postedBy._id.toString(),
      name: item.postedBy.name
    },
    createdAt: item.createdAt
  };
}

router.get('/my-activity', requireAuth, async (req, res, next) => {
  try {
    const [postedItems, claimedItems] = await Promise.all([
      Item.find({ postedBy: req.userId })
        .select('+claims')
        .sort({ createdAt: -1 })
        .populate({ path: 'postedBy', select: 'name' })
        .populate({ path: 'claims.claimant', select: 'name' }),
      Item.find({ 'claims.claimant': req.userId })
        .select('+claims')
        .sort({ createdAt: -1 })
        .populate({ path: 'postedBy', select: 'name email phone' })
    ]);

    const myPosts = postedItems.map((item) => ({
      ...serializeItem(item),
      claims: item.claims.map((claim) => ({
        id: claim.id,
        claimant: claim.claimant ? {
          id: claim.claimant.id,
          name: claim.claimant.name
        } : null,
        answer: claim.answer,
        status: claim.status,
        createdAt: claim.createdAt
      }))
    }));

    const myClaims = claimedItems.flatMap((item) => item.claims
      .filter((claim) => claim.claimant.toString() === req.userId)
      .map((claim) => ({
        item: serializeItem(item),
        claim: {
          id: claim.id,
          answer: claim.answer,
          status: claim.status,
          createdAt: claim.createdAt
        },
        ...(claim.status === 'APPROVED' && item.postedBy ? {
          finderContact: {
            name: item.postedBy.name,
            email: item.postedBy.email,
            phone: item.postedBy.phone || ''
          }
        } : {})
      })));

    return res.json({ myPosts, myClaims });
  } catch (error) {
    return next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { type, category, status, q } = req.query;
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    const coordinates = parseCoordinates(req.query);

    if (coordinates.error) {
      return res.status(400).json({ error: coordinates.error });
    }
    if (type !== undefined && !itemTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid item type' });
    }
    if (category !== undefined && !categories.includes(category)) {
      return res.status(400).json({ error: 'Invalid item category' });
    }
    if (status !== undefined && !itemStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid item status' });
    }
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({ error: 'page must be positive and limit must be between 1 and 50' });
    }
    if (q !== undefined && (typeof q !== 'string' || q.trim().length > 100)) {
      return res.status(400).json({ error: 'Search query must be 100 characters or fewer' });
    }

    const filter = { status: status || 'OPEN' };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (q && q.trim()) {
      const expression = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { title: expression },
        { description: expression },
        { landmark: expression }
      ];
    }

    let items;
    if (coordinates.latitude !== undefined) {
      const pipeline = [
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [coordinates.longitude, coordinates.latitude]
            },
            distanceField: 'distanceMeters',
            maxDistance: coordinates.distance,
            spherical: true,
            query: { status: status || 'OPEN', ...(type ? { type } : {}), ...(category ? { category } : {}) }
          }
        }
      ];
      if (filter.$or) pipeline.push({ $match: { $or: filter.$or } });
      pipeline.push(
        { $sort: { distanceMeters: 1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $project: {
            verificationQuestion: 0,
            claims: 0
          }
        }
      );
      items = await Item.aggregate(pipeline);
      await Item.populate(items, { path: 'postedBy', select: 'name' });
    } else {
      items = await Item.find(filter)
        .select('-verificationQuestion -claims')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('postedBy', 'name')
        .lean();
    }

    return res.json({ items, page, limit });
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireAuth, uploadItemImage, async (req, res, next) => {
  try {
    const { type, title, description, category, landmark, lat, lng, verificationQuestion } = req.body;
    if (!itemTypes.includes(type)) {
      return res.status(400).json({ error: 'type must be LOST or FOUND' });
    }
    if (!isValidString(title, 120) || !isValidString(description, 5000)) {
      return res.status(400).json({ error: 'A title (up to 120 characters) and description (up to 5000 characters) are required' });
    }
    if (!categories.includes(category)) {
      return res.status(400).json({ error: 'Invalid item category' });
    }
    if (!isValidString(landmark, 200)) {
      return res.status(400).json({ error: 'A landmark (up to 200 characters) is required' });
    }

    const coordinates = parseCoordinates({ lat, lng });
    if (coordinates.error || coordinates.latitude === undefined) {
      return res.status(400).json({ error: coordinates.error || 'Valid lat and lng coordinates are required' });
    }
    if (type === 'FOUND' && !isValidString(verificationQuestion, 500)) {
      return res.status(400).json({ error: 'FOUND items require a verification question' });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = await uploadImage(req.file.buffer);
    }

    const item = await Item.create({
      type,
      title: title.trim(),
      description: description.trim(),
      category,
      imageUrl,
      landmark: landmark.trim(),
      location: {
        type: 'Point',
        coordinates: [coordinates.longitude, coordinates.latitude]
      },
      ...(type === 'FOUND' ? { verificationQuestion: verificationQuestion.trim() } : {}),
      postedBy: req.userId
    });

    return res.status(201).json({
      item: {
        id: item.id,
        type: item.type,
        title: item.title,
        description: item.description,
        category: item.category,
        imageUrl: item.imageUrl,
        landmark: item.landmark,
        location: item.location,
        status: item.status,
        postedBy: req.userId,
        createdAt: item.createdAt
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/question', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid item id' });
    }

    const item = await Item.findById(req.params.id).select('+verificationQuestion');
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    if (item.postedBy.toString() === req.userId) {
      return res.status(403).json({ error: 'You cannot claim your own item' });
    }
    if (item.type !== 'FOUND' || item.status !== 'OPEN') {
      return res.status(409).json({ error: 'This item cannot receive claims' });
    }
    if (!item.verificationQuestion) {
      return res.status(409).json({ error: 'This item has no verification question' });
    }

    return res.json({ question: item.verificationQuestion });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/claim', requireAuth, async (req, res, next) => {
  try {
    const { answer } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid item id' });
    }
    if (!isValidString(answer, 1000)) {
      return res.status(400).json({ error: 'A claim answer of up to 1000 characters is required' });
    }

    const item = await Item.findById(req.params.id).select('+claims +verificationQuestion');
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    if (item.postedBy.toString() === req.userId) {
      return res.status(403).json({ error: 'You cannot claim your own item' });
    }
    if (item.type !== 'FOUND' || item.status !== 'OPEN') {
      return res.status(409).json({ error: 'This item cannot receive claims' });
    }
    if (!item.verificationQuestion) {
      return res.status(409).json({ error: 'This item has no verification question' });
    }

    const result = await Item.updateOne(
      {
        _id: item._id,
        status: 'OPEN',
        type: 'FOUND',
        'claims.claimant': { $ne: req.userId }
      },
      {
        $push: {
          claims: {
            claimant: req.userId,
            answer: answer.trim(),
            status: 'PENDING'
          }
        }
      }
    );
    if (result.modifiedCount !== 1) {
      return res.status(409).json({ error: 'A claim already exists or this item is no longer open' });
    }

    return res.status(201).json({ message: 'Claim submitted for review' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/claims/:claimId', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (
      !mongoose.Types.ObjectId.isValid(req.params.id) ||
      !mongoose.Types.ObjectId.isValid(req.params.claimId)
    ) {
      return res.status(400).json({ error: 'Invalid item or claim id' });
    }
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'status must be APPROVED or REJECTED' });
    }

    const item = await Item.findById(req.params.id).select('+claims');
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    if (item.postedBy.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only the poster can review claims' });
    }
    if (item.status !== 'OPEN') {
      return res.status(409).json({ error: 'Claims can only be reviewed while the item is open' });
    }

    const claim = item.claims.id(req.params.claimId);
    if (!claim || claim.status !== 'PENDING') {
      return res.status(404).json({ error: 'Pending claim not found' });
    }

    const update = {
      $set: { 'claims.$[selected].status': status }
    };
    const arrayFilters = [{ 'selected._id': claim._id, 'selected.status': 'PENDING' }];
    if (status === 'APPROVED') {
      update.$set.status = 'CLAIMED';
      update.$set['claims.$[otherPending].status'] = 'REJECTED';
      arrayFilters.push({
        'otherPending._id': { $ne: claim._id },
        'otherPending.status': 'PENDING'
      });
    }

    const result = await Item.updateOne(
      {
        _id: item._id,
        postedBy: req.userId,
        status: 'OPEN',
        claims: { $elemMatch: { _id: claim._id, status: 'PENDING' } }
      },
      update,
      { arrayFilters }
    );
    if (result.modifiedCount !== 1) {
      return res.status(409).json({ error: 'Claim was already reviewed or item is no longer open' });
    }

    return res.json({ claim: { id: claim.id, status }, itemStatus: status === 'APPROVED' ? 'CLAIMED' : 'OPEN' });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/resolve', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid item id' });
    }
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    if (item.postedBy.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only the poster can resolve this item' });
    }
    if (!['OPEN', 'CLAIMED'].includes(item.status)) {
      return res.status(409).json({ error: 'Only open or claimed items can be resolved' });
    }

    item.status = 'RESOLVED';
    await item.save();
    return res.json({ item: { id: item.id, status: item.status } });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
