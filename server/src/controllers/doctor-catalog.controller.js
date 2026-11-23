'use strict';

const { doctorCatalogService } = require('../services/doctor-catalog.service');

function createDoctorCatalogController({ service = doctorCatalogService } = {}) {
  async function listDoctors(req, res, next) {
    try {
      const doctors = await service.listDoctors({
        search: req.query.search,
        specialisationId: req.query.specialisationId,
        clinicId: req.query.clinicId,
      });

      res.status(200).json({
        success: true,
        data: doctors,
      });
    } catch (error) {
      next(error);
    }
  }

  async function getDoctor(req, res, next) {
    try {
      const doctor = await service.getDoctorById(req.params.doctorId);

      res.status(200).json({
        success: true,
        data: doctor,
      });
    } catch (error) {
      next(error);
    }
  }

  async function listAvailableSlots(req, res, next) {
    try {
      const slots = await service.listAvailableSlots({
        doctorId: req.params.doctorId,
        from: req.query.from,
        to: req.query.to,
        clinicId: req.query.clinicId,
      });

      res.status(200).json({
        success: true,
        data: slots,
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    listDoctors,
    getDoctor,
    listAvailableSlots,
  };
}

module.exports = {
  createDoctorCatalogController,
};
