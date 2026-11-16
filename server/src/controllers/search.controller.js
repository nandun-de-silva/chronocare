// HTTP only for the public search (CC-42, UC-08). The service does the work.
const { httpError } = require('../lib/http-error');
const search = require('../services/search.service');
const { doctorSearchQuery, serviceSearchQuery } = require('../schemas/search.schema');

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// Checks the query string (UC-08 5b). A wrong value is a 400 with a message per field.
function parseQuery(schema, query) {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Check the search and filters.',
      parsed.error.flatten().fieldErrors,
    );
  }
  return parsed.data;
}

const searchDoctors = handle(async (req, res) => {
  const { data, pagination } = await search.searchDoctors(parseQuery(doctorSearchQuery, req.query));
  res.json({ success: true, data, pagination });
});

const searchServices = handle(async (req, res) => {
  const { data, pagination } = await search.searchServices(
    parseQuery(serviceSearchQuery, req.query),
  );
  res.json({ success: true, data, pagination });
});

const listSpecialisations = handle(async (req, res) =>
  res.json({ success: true, data: await search.listSpecialisations() }),
);
const listClinics = handle(async (req, res) =>
  res.json({ success: true, data: await search.listClinics() }),
);
const listConsultationTypes = handle(async (req, res) =>
  res.json({ success: true, data: await search.listConsultationTypes() }),
);

module.exports = {
  searchDoctors,
  searchServices,
  listSpecialisations,
  listClinics,
  listConsultationTypes,
};
