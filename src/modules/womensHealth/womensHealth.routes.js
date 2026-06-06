'use strict';

const { Router } = require('express');
const controller = require('./womensHealth.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', controller.getRecords);
router.post('/', controller.addRecord);
router.put('/:id', controller.updateRecord);
router.delete('/:id', controller.deleteRecord);

module.exports = router;
