const ropService = require('../services/rop.service');
const { success } = require('../utils/apiResponse');

exports.runROP = async (req, res, next) => {
  try {
    await ropService.updateAllROP();
    const { generateAutoPOs } = require('../services/po.service');
    const autoPOIds = await generateAutoPOs();
    
    success(res, { message: 'Intelligence recalibrated!', autoPOs: autoPOIds.length }, 200);
  } catch (err) {
    next(err);
  }
};
