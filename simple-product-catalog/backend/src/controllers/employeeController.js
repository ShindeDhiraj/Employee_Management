const employeeService = require("../services/employeeService");

const employeeController = {
  getAll: (req, res) => {
    const {
      page = 1,
      limit = 10,
      q = "",
      dept = "",
      sort = "createdAt_desc",
    } = req.query;
    const result = employeeService.getAll({
      page: Number(page),
      limit: Number(limit),
      q,
      dept,
      sort,
    });
    res.json(result);
  },

  create: (req, res) => {
    const result = employeeService.create(req.body);
    if (result.error) return res.status(400).json({ error: result.error });
    res.status(201).json(result);
  },

  update: (req, res) => {
    const id = Number(req.params.id);
    const result = employeeService.update(id, req.body);
    if (result.error) return res.status(404).json({ error: result.error });
    res.json(result);
  },

  delete: (req, res) => {
    const id = Number(req.params.id);
    const result = employeeService.delete(id);
    if (result.error) return res.status(404).json({ error: result.error });
    res.json(result);
  },
};

module.exports = employeeController;
