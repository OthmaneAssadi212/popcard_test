import { AppError } from "../utils/AppError.js";

export const createOne = (Model) => async (req, res) => {
  const doc = await Model.create(req.body);

  return res.status(201).json({
    success: true,
    data: doc,
  });
};

export const getAll = (Model, populate = "") => async (req, res) => {
  let query = Model.find();

  if (populate) {
    query = query.populate(populate);
  }

  const docs = await query;

  return res.status(200).json({
    success: true,
    count: docs.length,
    data: docs,
  });
};

export const getOne = (Model, populate = "") => async (req, res) => {
  let query = Model.findById(req.params.id);

  if (populate) {
    query = query.populate(populate);
  }

  const doc = await query;

  if (!doc) {
    throw new AppError("Document not found", 404, "NOT_FOUND");
  }

  return res.status(200).json({
    success: true,
    data: doc,
  });
};

export const updateOne = (Model) => async (req, res) => {
  const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!doc) {
    throw new AppError("Document not found", 404, "NOT_FOUND");
  }

  return res.status(200).json({
    success: true,
    data: doc,
  });
};

export const deleteOne = (Model) => async (req, res) => {
  const doc = await Model.findByIdAndDelete(req.params.id);

  if (!doc) {
    throw new AppError("Document not found", 404, "NOT_FOUND");
  }

  return res.status(200).json({
    success: true,
    message: "Document deleted successfully",
  });
};