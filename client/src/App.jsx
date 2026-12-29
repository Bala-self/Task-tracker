import { useEffect, useState } from 'react';
import './App.css';

const configuredApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_URL = configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`;
const TOKEN_KEY = 'task-tracker-token';
const PAGE_SIZE = 8;

async function apiRequest(path, { token, ...options } = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }

  return data;
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [authTransition, setAuthTransition] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiRequest(path, {
        method: 'POST',
        body: JSON.stringify(body)
      });

      onLogin(data.token);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    if (mode === nextMode) {
      setError('');
      return;
    }

    setAuthTransition(nextMode === 'login' ? 'auth-card-entering-login' : 'auth-card-entering-register');
    setMode(nextMode);
    setError('');
  }

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <div className="brand brand-light">
          <span className="brand-mark">✓</span>
          <span>daymark</span>
        </div>
        <div className="intro-copy">
          <p className="eyebrow">A little more focus</p>
          <h1>Make room for the work that matters.</h1>
          <p className="intro-note">
            Keep your tasks in one calm place. Make a plan, take it one step at a time,
            and see what you have finished.
          </p>
        </div>
        <div className="intro-bottom">A simpler way to keep your day moving.</div>
      </section>

      <section className="auth-side">
        <div className={`auth-card ${authTransition}`}>
          <div className="brand brand-small">
            <span className="brand-mark">✓</span>
            <span>daymark</span>
          </div>

          <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Get started'}</p>
          <h2>{mode === 'login' ? 'Sign in to your space' : 'Create your account'}</h2>
          <p className="form-subtitle">
            {mode === 'login'
              ? 'Pick up where you left off.'
              : 'Your tasks will be ready whenever you are.'}
          </p>

          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button
              className={mode === 'login' ? 'active' : ''}
              type="button"
              onClick={() => changeMode('login')}
              role="tab"
              aria-selected={mode === 'login'}
            >
              Sign in
            </button>
            <button
              className={mode === 'register' ? 'active' : ''}
              type="button"
              onClick={() => changeMode('register')}
              role="tab"
              aria-selected={mode === 'register'}
            >
              Create account
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label>
                Your name
                <input
                  autoComplete="name"
                  maxLength="80"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Jordan Lee"
                  required
                  value={name}
                />
              </label>
            )}

            <label>
              Email address
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>

            <label>
              Password
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength="8"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                type="password"
                value={password}
              />
            </label>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="button button-primary auth-submit" disabled={busy} type="submit">
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="auth-footnote">
            Your account and tasks are private to you.
          </p>
        </div>
      </section>
    </main>
  );
}

function ChoicePicker({ label, options, value, onChange, compact = false, openUp = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value) || options[0];

  return (
    <div
      className={[
        'choice-picker',
        compact ? 'choice-picker-compact' : '',
        openUp ? 'choice-picker-up' : ''
      ].filter(Boolean).join(' ')}
    >
      <button
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${label}: ${selectedOption.label}`}
        className="choice-trigger"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span>{selectedOption.label}</span>
        <span aria-hidden="true" className="choice-chevron">⌄</span>
      </button>

      {isOpen && (
        <div aria-label={label} className="choice-menu" role="listbox">
          {options.map((option) => (
            <button
              aria-selected={value === option.value}
              className={value === option.value ? 'choice-option selected' : 'choice-option'}
              key={option.value || 'all'}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              role="option"
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DeleteConfirmation({ task, busy, error, onCancel, onConfirm }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        aria-describedby="delete-task-description"
        aria-labelledby="delete-task-title"
        aria-modal="true"
        className="delete-confirm-modal"
        role="alertdialog"
      >
        <p className="eyebrow">Remove task</p>
        <h2 id="delete-task-title">Delete this task?</h2>
        <p id="delete-task-description">
          This will permanently remove the task below.
        </p>
        <div className="delete-task-name">{task.title}</div>
        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="modal-actions">
          <button
            className="button button-quiet"
            disabled={busy}
            onClick={onCancel}
            type="button"
          >
            Keep task
          </button>
          <button
            className="button button-danger"
            disabled={busy}
            onClick={onConfirm}
            type="button"
          >
            {busy ? 'Deleting…' : 'Delete task'}
          </button>
        </div>
      </section>
    </div>
  );
}

function TaskForm({ task, busy, error, onClose, onSave }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [dueDate, setDueDate] = useState(
    toLocalDateTime(task?.dueDate || getDefaultDueDate())
  );

  function handleSubmit(event) {
    event.preventDefault();
    onSave({
      ...(task ? { id: task._id } : {}),
      title,
      description,
      status,
      priority,
      dueDate: new Date(dueDate).toISOString()
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section aria-labelledby="task-form-title" aria-modal="true" className="task-modal" role="dialog">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{task ? 'Make an adjustment' : 'Add to your list'}</p>
            <h2 id="task-form-title">{task ? 'Edit task' : 'New task'}</h2>
          </div>
          <button aria-label="Close form" className="icon-button" onClick={onClose} type="button">
            ×
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Task name
            <input
              autoFocus
              maxLength="120"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What needs doing?"
              required
              value={title}
            />
          </label>

          <label>
            A few details <span className="optional-label">Optional</span>
            <textarea
              maxLength="2000"
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a note or reminder…"
              rows="3"
              value={description}
            />
          </label>

          <div className="date-time-field">
            <span className="field-label">Due date and time</span>
            <CalendarPicker onChange={setDueDate} value={dueDate} />
            <span className="field-hint">The time uses your local time zone.</span>
          </div>

          <div className="form-row">
            <div className="form-field">
              <span className="field-label">Priority</span>
              <ChoicePicker
                label="Priority"
                onChange={setPriority}
                openUp
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' }
                ]}
                value={priority}
              />
            </div>

            <div className="form-field">
              <span className="field-label">Status</span>
              <ChoicePicker
                label="Status"
                onChange={setStatus}
                openUp
                options={[
                  { value: 'todo', label: 'To do' },
                  { value: 'in-progress', label: 'In progress' },
                  { value: 'done', label: 'Completed' }
                ]}
                value={status}
              />
            </div>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="modal-actions">
            <button className="button button-quiet" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={busy} type="submit">
              {busy ? 'Saving…' : task ? 'Save changes' : 'Add task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CalendarPicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [openTimePart, setOpenTimePart] = useState('');
  const selectedDate = new Date(value);
  const [shownMonth, setShownMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const firstDayOfMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), 1);
  const daysInMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0).getDate();
  const dayCount = Math.ceil((firstDayOfMonth.getDay() + daysInMonth) / 7) * 7;
  const calendarDays = Array.from({ length: dayCount }, (_, index) =>
    new Date(
      shownMonth.getFullYear(),
      shownMonth.getMonth(),
      index - firstDayOfMonth.getDay() + 1
    )
  );
  const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  function changeMonth(amount) {
    setShownMonth((month) =>
      new Date(month.getFullYear(), month.getMonth() + amount, 1)
    );
  }

  function chooseDate(date) {
    const updatedDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      selectedDate.getHours(),
      selectedDate.getMinutes()
    );

    if (updatedDate <= new Date()) {
      const nextMinute = new Date();
      nextMinute.setSeconds(0, 0);
      nextMinute.setMinutes(nextMinute.getMinutes() + 1);
      updatedDate.setHours(nextMinute.getHours(), nextMinute.getMinutes(), 0, 0);
    }

    setShownMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    onChange(toLocalDateTime(updatedDate));
  }

  function changeTime(hour, minute, period) {
    let hours = Number(hour) % 12;
    if (period === 'PM') hours += 12;

    const updatedDate = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      hours,
      Number(minute)
    );

    if (updatedDate <= new Date()) return;
    onChange(toLocalDateTime(updatedDate));
  }

  const hour12 = selectedDate.getHours() % 12 || 12;
  const minute = String(selectedDate.getMinutes()).padStart(2, '0');
  const period = selectedDate.getHours() >= 12 ? 'PM' : 'AM';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const minutes = Array.from({ length: 60 }, (_, index) =>
    String(index).padStart(2, '0')
  );
  const hours = Array.from({ length: 12 }, (_, index) => index + 1);

  function isPastTime(hour, minuteValue, periodValue) {
    let hour24 = Number(hour) % 12;
    if (periodValue === 'PM') hour24 += 12;

    const time = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      hour24,
      Number(minuteValue)
    );

    return time <= new Date();
  }

  function chooseToday() {
    const now = new Date();
    now.setSeconds(0, 0);
    now.setMinutes(now.getMinutes() + 1);
    onChange(toLocalDateTime(now));
    setShownMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  }

  return (
    <div className="calendar-picker">
      <button
        aria-label={`Due date and time: ${selectedDate.toLocaleString()}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="calendar-trigger"
        onClick={() => {
          if (!isOpen) {
            setShownMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
          }
          setIsOpen((open) => !open);
        }}
        type="button"
      >
        <span aria-hidden="true" className="calendar-icon">▦</span>
        <span className="calendar-value">
          {selectedDate.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })}
          <span>at</span>
          {selectedDate.toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit'
          })}
        </span>
        <span aria-hidden="true" className="calendar-chevron">⌄</span>
      </button>

      {isOpen && (
        <div aria-label="Choose due date and time" className="calendar-popover" role="dialog">
          <div className="calendar-heading">
            <button
              aria-label="Previous month"
              className="calendar-nav"
              onClick={() => changeMonth(-1)}
              type="button"
            >
              ‹
            </button>
            <strong>
              {shownMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </strong>
            <button
              aria-label="Next month"
              className="calendar-nav"
              onClick={() => changeMonth(1)}
              type="button"
            >
              ›
            </button>
          </div>

          <div aria-hidden="true" className="calendar-grid calendar-weekdays">
            {weekdays.map((day) => <span key={day}>{day}</span>)}
          </div>

          <div className="calendar-grid calendar-days">
            {calendarDays.map((date) => {
              const isSelected = date.toDateString() === selectedDate.toDateString();
              const isOutsideMonth = date.getMonth() !== shownMonth.getMonth();
              const isToday = date.toDateString() === new Date().toDateString();
              const isPastDate = date < today;

              return (
                <button
                  aria-label={date.toLocaleDateString()}
                  aria-pressed={isSelected}
                  disabled={isPastDate}
                  className={[
                    'calendar-day',
                    isSelected ? 'selected' : '',
                    isOutsideMonth ? 'outside-month' : '',
                    isToday ? 'today' : '',
                    isPastDate ? 'past-date' : ''
                  ].filter(Boolean).join(' ')}
                  key={date.toISOString()}
                  onClick={() => chooseDate(date)}
                  type="button"
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="calendar-time">
            <span>Time</span>
            <div className="calendar-time-fields">
              <div className="time-unit">
                <button
                  aria-expanded={openTimePart === 'hour'}
                  aria-label={`Hour: ${hour12}`}
                  className="time-trigger"
                  onClick={() => setOpenTimePart(openTimePart === 'hour' ? '' : 'hour')}
                  type="button"
                >
                  {String(hour12).padStart(2, '0')} <span aria-hidden="true">⌄</span>
                </button>
                {openTimePart === 'hour' && (
                  <div aria-label="Choose hour" className="time-option-menu">
                    {hours.map((hour) => (
                      <button
                        aria-pressed={hour === hour12}
                        className={hour === hour12 ? 'time-option active' : 'time-option'}
                        disabled={isPastTime(hour, 59, period)}
                        key={hour}
                        onClick={() => {
                          changeTime(hour, minute, period);
                          setOpenTimePart('');
                        }}
                        type="button"
                      >
                        {String(hour).padStart(2, '0')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span aria-hidden="true" className="time-separator">:</span>

              <div className="time-unit">
                <button
                  aria-expanded={openTimePart === 'minute'}
                  aria-label={`Minute: ${minute}`}
                  className="time-trigger"
                  onClick={() => setOpenTimePart(openTimePart === 'minute' ? '' : 'minute')}
                  type="button"
                >
                  {minute} <span aria-hidden="true">⌄</span>
                </button>
                {openTimePart === 'minute' && (
                  <div aria-label="Choose minute" className="time-option-menu">
                    {minutes.map((value) => (
                      <button
                        aria-pressed={value === minute}
                        className={value === minute ? 'time-option active' : 'time-option'}
                        disabled={isPastTime(hour12, value, period)}
                        key={value}
                        onClick={() => {
                          changeTime(hour12, value, period);
                          setOpenTimePart('');
                        }}
                        type="button"
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="time-unit">
                <button
                  aria-expanded={openTimePart === 'period'}
                  aria-label={`Period: ${period}`}
                  className="time-trigger period-trigger"
                  onClick={() => setOpenTimePart(openTimePart === 'period' ? '' : 'period')}
                  type="button"
                >
                  {period} <span aria-hidden="true">⌄</span>
                </button>
                {openTimePart === 'period' && (
                  <div aria-label="Choose AM or PM" className="time-option-menu">
                    {['AM', 'PM'].map((value) => (
                      <button
                        aria-pressed={value === period}
                        className={value === period ? 'time-option active' : 'time-option'}
                        disabled={isPastTime(11, 59, value)}
                        key={value}
                        onClick={() => {
                          changeTime(hour12, minute, value);
                          setOpenTimePart('');
                        }}
                        type="button"
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="calendar-footer">
            <button className="calendar-text-button" onClick={chooseToday} type="button">
              Today
            </button>
            <button className="calendar-done-button" onClick={() => setIsOpen(false)} type="button">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function toLocalDateTime(value) {
  const date = value ? new Date(value) : new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function getDefaultDueDate() {
  const date = new Date();
  date.setSeconds(0, 0);
  date.setMinutes(date.getMinutes() + 5);
  return date;
}

function formatDueDate(value) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function Dashboard({ token, user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({ todo: 0, 'in-progress': 0, done: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formTask, setFormTask] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState('');
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [refreshNumber, setRefreshNumber] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort: 'dueDate',
        order: 'asc'
      });

      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);

      try {
        const [taskData, summaryData] = await Promise.all([
          apiRequest(`/tasks?${params}`, { token }),
          apiRequest('/tasks/summary/status', { token })
        ]);

        if (!active) return;

        setTasks(taskData.tasks);
        setPages(Math.max(taskData.pagination.pages, 1));
        setTotal(taskData.pagination.total);

        const counts = { todo: 0, 'in-progress': 0, done: 0 };
        summaryData.summary.forEach((item) => {
          counts[item.status] = item.count;
        });
        setSummary(counts);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, [token, page, search, status, priority, refreshNumber]);

  function openForm(task = null) {
    setFormTask(task);
    setFormOpen(true);
    setError('');
  }

  async function saveTask(values) {
    setSaving(true);
    setError('');

    try {
      const path = values.id ? `/tasks/${values.id}` : '/tasks';
      const method = values.id ? 'PUT' : 'POST';

      await apiRequest(path, {
        token,
        method,
        body: JSON.stringify({
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          dueDate: values.dueDate
        })
      });

      setFormOpen(false);
      setRefreshNumber((number) => number + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(task, nextStatus) {
    if (task.status === nextStatus) return;

    setBusyTaskId(task._id);
    setError('');

    try {
      await apiRequest(`/tasks/${task._id}`, {
        token,
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setRefreshNumber((number) => number + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyTaskId('');
    }
  }

  async function deleteTask() {
    if (!taskToDelete) return;

    setBusyTaskId(taskToDelete._id);
    setDeleteError('');

    try {
      await apiRequest(`/tasks/${taskToDelete._id}`, { token, method: 'DELETE' });
      setTaskToDelete(null);
      if (tasks.length === 1 && page > 1) setPage(page - 1);
      else setRefreshNumber((number) => number + 1);
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setBusyTaskId('');
    }
  }

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a aria-label="Daymark home" className="brand" href="#">
          <span className="brand-mark">✓</span>
          <span>daymark</span>
        </a>
        <div className="topbar-right">
          <span className="user-greeting">Hello, {user.name}</span>
          <button className="button button-quiet signout-button" onClick={onLogout} type="button">
            Sign out
          </button>
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">Your personal workspace</p>
            <h1>Good things, one task at a time.</h1>
            <p className="welcome-note">A clear list makes it easier to get started.</p>
          </div>
          <button className="button button-primary add-task-button" onClick={() => openForm()} type="button">
            <span aria-hidden="true">＋</span> Add a task
          </button>
        </section>

        <section aria-label="Task totals" className="summary-grid">
          <article className="summary-card summary-total">
            <span className="summary-icon">✳</span>
            <div>
              <p>All tasks</p>
              <strong>{total}</strong>
            </div>
          </article>
          <article className="summary-card">
            <span className="summary-icon icon-todo">○</span>
            <div>
              <p>To do</p>
              <strong>{summary.todo}</strong>
            </div>
          </article>
          <article className="summary-card">
            <span className="summary-icon icon-progress">↗</span>
            <div>
              <p>In progress</p>
              <strong>{summary['in-progress']}</strong>
            </div>
          </article>
          <article className="summary-card">
            <span className="summary-icon icon-done">✓</span>
            <div>
              <p>Completed</p>
              <strong>{summary.done}</strong>
            </div>
          </article>
        </section>

        <section className="task-section">
          <div className="section-heading">
            <div>
              <h2>Your tasks</h2>
              <p>Small steps add up.</p>
            </div>
            <span className="task-count">{total} {total === 1 ? 'task' : 'tasks'}</span>
          </div>

          <div className="filter-bar">
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                aria-label="Search tasks"
                onChange={(event) => updateFilter(setSearch, event.target.value)}
                placeholder="Find a task…"
                type="search"
                value={search}
              />
            </label>
            <div className="filter-select">
              <ChoicePicker
                compact
                label="Filter by status"
                onChange={(value) => updateFilter(setStatus, value)}
                options={[
                  { value: '', label: 'All statuses' },
                  { value: 'todo', label: 'To do' },
                  { value: 'in-progress', label: 'In progress' },
                  { value: 'done', label: 'Completed' }
                ]}
                value={status}
              />
            </div>
            <div className="filter-select">
              <ChoicePicker
                compact
                label="Filter by priority"
                onChange={(value) => updateFilter(setPriority, value)}
                options={[
                  { value: '', label: 'All priorities' },
                  { value: 'high', label: 'High priority' },
                  { value: 'medium', label: 'Medium priority' },
                  { value: 'low', label: 'Low priority' }
                ]}
                value={priority}
              />
            </div>
          </div>

          {error && (
            <div className="notice notice-error" role="alert">
              <span>{error}</span>
              <button onClick={() => setRefreshNumber((number) => number + 1)} type="button">
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div aria-live="polite" className="loading-state">
              <span className="spinner" />
              <p>Getting your tasks…</p>
            </div>
          ) : tasks.length ? (
            <div className="task-list">
              {tasks.map((task) => (
                <article className={`task-card ${task.status === 'done' ? 'task-complete' : ''}`} key={task._id}>
                  <div className="task-main">
                    <div className="task-title-row">
                      <h3>{task.title}</h3>
                      <span className={`priority-tag priority-${task.priority}`}>{task.priority}</span>
                    </div>
                    {task.description && <p className="task-description">{task.description}</p>}
                    <div className="task-meta">
                      <span className="due-date"><span aria-hidden="true">◷</span> {formatDueDate(task.dueDate)}</span>
                    </div>

                    <div aria-label={`Status for ${task.title}`} className="status-switch" role="group">
                      {[
                        { value: 'todo', label: 'To do' },
                        { value: 'in-progress', label: 'In progress' },
                        { value: 'done', label: 'Completed' }
                      ].map((option) => (
                        <button
                          aria-label={`Set ${task.title} to ${option.label}`}
                          aria-pressed={task.status === option.value}
                          className={`status-option status-option-${option.value} ${task.status === option.value ? 'active' : ''}`}
                          disabled={busyTaskId === task._id}
                          key={option.value}
                          onClick={() => changeStatus(task, option.value)}
                          type="button"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                    {task.status === 'done' && (
                      <span className="mobile-completed-label">Completed</span>
                    )}
                  </div>

                  <div className="task-actions">
                    <button
                      aria-label={`Edit ${task.title}`}
                      className="icon-button"
                      onClick={() => openForm(task)}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      aria-label={`Delete ${task.title}`}
                      className="icon-button delete-button"
                      disabled={busyTaskId === task._id}
                      onClick={() => {
                        setDeleteError('');
                        setTaskToDelete(task);
                      }}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true" className="empty-mark">✳</span>
              <h3>{search || status || priority ? 'No tasks match those filters' : 'Your list is wide open'}</h3>
              <p>
                {search || status || priority
                  ? 'Try another search or clear a filter.'
                  : 'Add a task when something comes to mind.'}
              </p>
              {!search && !status && !priority && (
                <button className="button button-primary" onClick={() => openForm()} type="button">
                  Add your first task
                </button>
              )}
            </div>
          )}

          <div className="pagination">
            <span>Page {page} of {pages}</span>
            <div>
              <button
                className="button button-quiet"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                type="button"
              >
                ← Previous
              </button>
              <button
                className="button button-quiet"
                disabled={page >= pages || loading}
                onClick={() => setPage((current) => current + 1)}
                type="button"
              >
                Next →
              </button>
            </div>
          </div>
        </section>

        <footer className="page-footer">One thing at a time is still progress.</footer>
      </main>

        <button
          aria-label="Add a task"
          className="mobile-add-button"
          onClick={() => openForm()}
          type="button"
        >
          +
        </button>

      {formOpen && (
        <TaskForm
          busy={saving}
          error={error}
          onClose={() => setFormOpen(false)}
          onSave={saveTask}
          task={formTask}
        />
      )}

      {taskToDelete && (
        <DeleteConfirmation
          busy={busyTaskId === taskToDelete._id}
          error={deleteError}
          onCancel={() => setTaskToDelete(null)}
          onConfirm={deleteTask}
          task={taskToDelete}
        />
      )}
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(token));

  useEffect(() => {
    let active = true;

    if (!token) {
      return () => {
        active = false;
      };
    }

    apiRequest('/auth/me', { token })
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  function handleLogin(nextToken) {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setCheckingSession(true);
    setToken(nextToken);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setCheckingSession(false);
    setToken('');
    setUser(null);
  }

  if (checkingSession) {
    return (
      <main className="session-loading">
        <span className="spinner" />
        <p>Getting your space ready…</p>
      </main>
    );
  }

  if (!token || !user) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return <Dashboard onLogout={handleLogout} token={token} user={user} />;
}
