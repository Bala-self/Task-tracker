const express = require('express');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

const router = express.Router();

// All task routes need a valid login.
router.use(auth);

// Check task fields before saving or updating anything.
function checkTaskInput(body, partial = false, allowPastDueDate = false) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Request body must be an object'];
  }

  if (body.title === undefined) {
    if (!partial) errors.push('Title is required');
  } else if (typeof body.title !== 'string') {
    errors.push('Title must be text');
  } else if (!body.title.trim()) {
    errors.push('Title is required');
  } else if (body.title.trim().length > 120) {
    errors.push('Title must be 120 characters or fewer');
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      errors.push('Description must be text');
    } else if (body.description.length > 2000) {
      errors.push('Description must be 2000 characters or fewer');
    }
  }
  if (body.status !== undefined && !['todo', 'in-progress', 'done'].includes(body.status)) {
    errors.push('Status must be todo, in-progress or done');
  }
  if (body.priority !== undefined && !['low', 'medium', 'high'].includes(body.priority)) {
    errors.push('Priority must be low, medium or high');
  }
  if (body.dueDate === undefined) {
    if (!partial) errors.push('Due date is required');
  } else if (typeof body.dueDate !== 'string' || Number.isNaN(Date.parse(body.dueDate))) {
    errors.push('Due date must be a valid date');
  } else if (!allowPastDueDate && Date.parse(body.dueDate) <= Date.now()) {
    errors.push('Due date and time must be in the future');
  }

  return errors;
}

router.get('/', async (req, res, next) => {
  try {
    // Check query values before using them in the database request.
    const errors = [];
    const pageValue = req.query.page;
    const limitValue = req.query.limit;
    const validStatuses = ['todo', 'in-progress', 'done'];
    const validPriorities = ['low', 'medium', 'high'];

    if (
      pageValue !== undefined &&
      (!/^\d+$/.test(pageValue) || Number(pageValue) < 1)
    ) {
      errors.push('Page must be a positive whole number');
    }
    if (
      limitValue !== undefined &&
      (!/^\d+$/.test(limitValue) || Number(limitValue) < 1 || Number(limitValue) > 100)
    ) {
      errors.push('Limit must be a whole number between 1 and 100');
    }
    if (req.query.search !== undefined && typeof req.query.search !== 'string') {
      errors.push('Search must be text');
    }
    if (req.query.status !== undefined && !validStatuses.includes(req.query.status)) {
      errors.push('Status must be todo, in-progress or done');
    }
    if (req.query.priority !== undefined && !validPriorities.includes(req.query.priority)) {
      errors.push('Priority must be low, medium or high');
    }
    if (req.query.sort !== undefined && req.query.sort !== 'dueDate') {
      errors.push('Sort must be dueDate');
    }
    if (req.query.order !== undefined && !['asc', 'desc'].includes(req.query.order)) {
      errors.push('Order must be asc or desc');
    }
    if (errors.length) {
      return res.status(400).json({ message: 'Please check the task filters', errors });
    }

    const page = Number(pageValue || 1);
    const limit = Number(limitValue || 10);

    // Always include the owner so users only see their own tasks.
    const filter = { owner: req.user._id };

    if (req.query.search) {
      const words = req.query.search.trim();
      if (words) {
        filter.title = {
          $regex: words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
          $options: 'i'
        };
      }
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const sortDirection = req.query.order === 'desc' ? -1 : 1;
    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .sort({ dueDate: sortDirection })
        .skip((page - 1) * limit)
        .limit(limit),
      Task.countDocuments(filter)
    ]);

    res.json({
      tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/summary/status', async (req, res, next) => {
  try {
    // Count this user's tasks in each status.
    const summary = await Task.aggregate([
      { $match: { owner: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    const countsByStatus = new Map(summary.map((item) => [item._id, item.count]));
    res.json({
      summary: ['todo', 'in-progress', 'done'].map((status) => ({
        status,
        count: countsByStatus.get(status) || 0
      }))
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    // Find by both task ID and owner to keep tasks private.
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const errors = checkTaskInput(req.body);
    if (errors.length) {
      return res.status(400).json({ message: 'Please check the task details', errors });
    }

    // Use the signed-in user as the task owner.
    const task = await Task.create({
      title: req.body.title.trim(),
      description: (req.body.description || '').trim(),
      status: req.body.status || 'todo',
      priority: req.body.priority || 'medium',
      dueDate: req.body.dueDate,
      owner: req.user._id
    });
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existingTask = await Task.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!existingTask) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const keepsSameDueDate =
      typeof req.body?.dueDate === 'string' &&
      Date.parse(req.body.dueDate) === existingTask.dueDate.getTime();
    const errors = checkTaskInput(req.body, false, keepsSameDueDate);
    if (errors.length) {
      return res.status(400).json({ message: 'Please check the task details', errors });
    }

    // Replace the task only if it belongs to this user.
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      {
        title: req.body.title.trim(),
        description: (req.body.description || '').trim(),
        status: req.body.status || 'todo',
        priority: req.body.priority || 'medium',
        dueDate: req.body.dueDate
      },
      { new: true, runValidators: true }
    );

    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    // Only allow task fields to be changed, not the owner or MongoDB ID.
    const allowed = ['title', 'description', 'status', 'priority', 'dueDate'];
    const updates = {};

    const errors = checkTaskInput(req.body, true);
    if (errors.length) {
      return res.status(400).json({ message: 'Please check the task details', errors });
    }

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: 'No task fields were provided' });
    }

    if (updates.title !== undefined) updates.title = updates.title.trim();
    if (updates.description !== undefined) {
      updates.description = updates.description.trim();
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    // Delete only when the task belongs to the signed-in user.
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted', id: task._id });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
