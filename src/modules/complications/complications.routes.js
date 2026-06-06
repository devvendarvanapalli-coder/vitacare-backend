'use strict';

const { Router } = require('express');
const controller = require('./complications.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', controller.getAll);
router.get('/latest', controller.getLatest);

module.exports = router;
