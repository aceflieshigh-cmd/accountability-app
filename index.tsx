import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";

const todayISO = new Date().toISOString().slice(0, 10);

// 👉 Change names here whenever you want.
const PEOPLE = ["Harnoor", "Jahnvi"];
const STICKERS = ["⭐", "🌟", "💖", "🔥", "🏆", "🌈", "✨"];
const STICKERS_PER_COFFEE = 14;
const MAX_COFFEES_PER_MONTH = 2;
const currentMonthKey = new Date().toISOString().slice(0, 7);

function createTask(id, person, task) {
  return {
    id,
    date: todayISO,
    person,
    task,
    done: false,
    coffee: false,
    money: 0,
    junkFood: false,
    junkMoney: 0,
    bedTime: "",
    sleepTime: "",
    wakeTime: "",
    sticker: "⭐",
    feeling: 5,
  };
}

const starterTasks = [
  createTask(1, PEOPLE[0], "Study for 1 hour"),
  createTask(2, PEOPLE[0], "No scrolling after 10 PM"),
  createTask(3, PEOPLE[1], "Drink enough water"),
  createTask(4, PEOPLE[1], "Make boyfriend sleep on time"),
];

function parseTime(time) {
  if (!time || typeof time !== "string" || !time.includes(":")) return null;
  const [hour, minute] = time.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
  return { hour, minute };
}

function isLate(time) {
  const parsed = parseTime(time);
  if (!parsed) return false;
  return parsed.hour > 23 || (parsed.hour === 23 && parsed.minute > 0);
}

function isOnTime(time) {
  const parsed = parseTime(time);
  if (!parsed) return false;
  return parsed.hour < 23 || (parsed.hour === 23 && parsed.minute === 0);
}

function calculateDailyMoneyTotal(tasks, amountKey) {
  const dailyAmounts = new Map();

  tasks.forEach((task) => {
    const key = `${task.date}-${task.person}`;
    const amount = Number(task[amountKey] || 0);

    if (!dailyAmounts.has(key)) {
      dailyAmounts.set(key, amount);
    } else if (amount > dailyAmounts.get(key)) {
      dailyAmounts.set(key, amount);
    }
  });

  return [...dailyAmounts.values()].reduce((sum, amount) => sum + amount, 0);
}

function calculatePersonMoneyTotal(tasks, person, amountKey) {
  return calculateDailyMoneyTotal(
    tasks.filter((task) => task.person === person),
    amountKey
  );
}

function calculateCoffeeTotal(tasks) {
  return calculateDailyMoneyTotal(tasks, "money");
}

function calculateJunkFoodTotal(tasks) {
  return calculateDailyMoneyTotal(tasks, "junkMoney");
}

function getMonthlyTasks(tasks, dateISO) {
  const target = new Date(dateISO);
  return tasks.filter((task) => {
    const taskDate = new Date(task.date);
    return taskDate.getFullYear() === target.getFullYear() && taskDate.getMonth() === target.getMonth();
  });
}

function getTasksForPerson(tasks, person, date) {
  return tasks.filter((task) => task.person === person && task.date === date);
}

function getFeelingStyle(value) {
  if (value <= 3) return { box: "bg-red-100", text: "text-red-700", label: "Low" };
  if (value <= 7) return { box: "bg-yellow-100", text: "text-yellow-700", label: "Okay" };
  return { box: "bg-green-100", text: "text-green-700", label: "Good" };
}

function deleteTaskById(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

function getStickerForDay(tasks, person, day, dateISO) {
  const target = new Date(dateISO);
  const matchingTasks = tasks.filter((task) => {
    const taskDate = new Date(task.date);
    return (
      task.person === person &&
      taskDate.getFullYear() === target.getFullYear() &&
      taskDate.getMonth() === target.getMonth() &&
      taskDate.getDate() === day &&
      task.sticker &&
      isOnTime(task.bedTime)
    );
  });

  return matchingTasks.length > 0 ? matchingTasks[matchingTasks.length - 1].sticker : "";
}

function getDailyValue(tasks, person, day, dateISO, field) {
  const target = new Date(dateISO);
  const matching = tasks
    .filter((task) => {
      const taskDate = new Date(task.date);
      return (
        task.person === person &&
        taskDate.getFullYear() === target.getFullYear() &&
        taskDate.getMonth() === target.getMonth() &&
        taskDate.getDate() === day
      );
    })
    .reverse();

  const item = matching.find((task) => task[field] !== undefined && task[field] !== "");
  return item ? item[field] : "";
}

function calculateSleepHours(sleepTime, wakeTime) {
  const sleep = parseTime(sleepTime);
  const wake = parseTime(wakeTime);

  if (!sleep || !wake) return "";

  const sleepMinutes = sleep.hour * 60 + sleep.minute;
  let wakeMinutes = wake.hour * 60 + wake.minute;

  if (wakeMinutes <= sleepMinutes) {
    wakeMinutes += 24 * 60;
  }

  const totalMinutes = wakeMinutes - sleepMinutes;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
}

function getDailySleepSummary(tasks, person, day, dateISO) {
  const sleepTime = getDailyValue(tasks, person, day, dateISO, "sleepTime");
  const wakeTime = getDailyValue(tasks, person, day, dateISO, "wakeTime");
  const slept = calculateSleepHours(sleepTime, wakeTime);

  if (!sleepTime && !wakeTime) return "";
  if (!slept) return `${sleepTime || "?"} → ${wakeTime || "?"}`;
  return `${sleepTime} → ${wakeTime} (${slept})`;
}

function countEarnedStickers(tasks, person, dateISO) {
  const target = new Date(dateISO);
  const stickerDays = new Set();

  tasks.forEach((task) => {
    const taskDate = new Date(task.date);
    const sameMonth = taskDate.getFullYear() === target.getFullYear() && taskDate.getMonth() === target.getMonth();

    if (task.person === person && sameMonth && task.sticker && isOnTime(task.bedTime)) {
      stickerDays.add(taskDate.getDate());
    }
  });

  return stickerDays.size;
}

function calculateAvailableCoffeeRewards(stickerCount, coffeesAvailed) {
  const earnedCoffees = Math.min(Math.floor(stickerCount / STICKERS_PER_COFFEE), MAX_COFFEES_PER_MONTH);
  return Math.max(earnedCoffees - coffeesAvailed, 0);
}

function calculateStickerProgress(stickerCount, coffeesAvailed) {
  if (coffeesAvailed >= MAX_COFFEES_PER_MONTH) return STICKERS_PER_COFFEE;
  return Math.min(stickerCount - coffeesAvailed * STICKERS_PER_COFFEE, STICKERS_PER_COFFEE);
}

function countLateNightsByDay(tasks, dateISO) {
  const target = new Date(dateISO);
  const lateDays = new Set();

  tasks.forEach((task) => {
    const taskDate = new Date(task.date);
    const sameMonth = taskDate.getFullYear() === target.getFullYear() && taskDate.getMonth() === target.getMonth();
    if (sameMonth && isLate(task.bedTime)) lateDays.add(taskDate.getDate());
  });

  return lateDays.size;
}

// Tiny built-in tests for pure logic.
console.assert(isLate("23:01") === true, "23:01 should count as late");
console.assert(isLate("23:00") === false, "23:00 should not count as late");
console.assert(isLate("22:59") === false, "22:59 should not count as late");
console.assert(isLate("") === false, "Empty time should not count as late");
console.assert(isOnTime("23:00") === true, "23:00 should be on time");
console.assert(isOnTime("23:30") === false, "23:30 should be late");
console.assert(calculateCoffeeTotal([{ date: "2026-04-01", person: "A", money: 50 }, { date: "2026-04-02", person: "A", money: "30" }, { date: "2026-04-03", person: "A", money: "" }]) === 80, "Coffee total should be 80");
console.assert(calculateJunkFoodTotal([{ date: "2026-04-01", person: "A", junkMoney: 70 }, { date: "2026-04-02", person: "A", junkMoney: "20" }, { date: "2026-04-03", person: "A", junkMoney: "" }]) === 90, "Junk food total should be 90");
console.assert(calculatePersonMoneyTotal([{ date: "2026-04-01", person: "A", money: 50 }, { date: "2026-04-01", person: "B", money: 30 }], "A", "money") === 50, "Person A coffee total should be separate");
console.assert(calculatePersonMoneyTotal([{ date: "2026-04-01", person: "A", junkMoney: 70 }, { date: "2026-04-01", person: "B", junkMoney: 20 }], "B", "junkMoney") === 20, "Person B junk total should be separate");
console.assert(calculateCoffeeTotal([{ date: "2026-04-01", person: "A", money: 50 }, { date: "2026-04-01", person: "A", money: 50 }]) === 50, "Same person's same-day coffee money should count once, not double");
console.assert(calculateJunkFoodTotal([{ date: "2026-04-01", person: "A", junkMoney: 70 }, { date: "2026-04-01", person: "A", junkMoney: 70 }]) === 70, "Same person's same-day junk money should count once, not double");
console.assert(getTasksForPerson(starterTasks, PEOPLE[0], todayISO).length === 2, "First person should start with 2 tasks");
console.assert(getTasksForPerson(starterTasks, PEOPLE[1], todayISO).length === 2, "Second person should start with 2 tasks");
console.assert(deleteTaskById(starterTasks, 1).length === 3, "Deleting one task should leave 3 tasks");
console.assert(createTask(99, PEOPLE[1], "Test").feeling === 5, "New tasks should start with feeling 5");
console.assert(createTask(100, PEOPLE[1], "Test").sticker === "⭐", "New tasks should start with star sticker");
console.assert(getFeelingStyle(2).box.includes("red"), "Feeling 2 should be red zone");
console.assert(getFeelingStyle(5).box.includes("yellow"), "Feeling 5 should be yellow zone");
console.assert(getFeelingStyle(9).box.includes("green"), "Feeling 9 should be green zone");
console.assert(getFeelingStyle(1).label === "Low", "Feeling 1 should be labelled Low");
console.assert(getFeelingStyle(10).label === "Good", "Feeling 10 should be labelled Good");
console.assert(getStickerForDay([{ ...createTask(200, PEOPLE[1], "Sleep win"), bedTime: "23:00", sticker: "🌟" }], PEOPLE[1], new Date().getDate(), todayISO) === "🌟", "Sticker should show when bedtime is 23:00");
console.assert(getStickerForDay([{ ...createTask(201, PEOPLE[1], "Sleep late"), bedTime: "23:30", sticker: "🌟" }], PEOPLE[1], new Date().getDate(), todayISO) === "", "Sticker should not show when bedtime is after 23:00");
console.assert(getDailyValue([{ ...createTask(250, PEOPLE[1], "Mood"), feeling: 8 }], PEOPLE[1], new Date().getDate(), todayISO, "feeling") === 8, "Daily feeling value should be found");
console.assert(getDailyValue([{ ...createTask(251, PEOPLE[1], "Sleep"), sleepTime: "22:20" }], PEOPLE[1], new Date().getDate(), todayISO, "sleepTime") === "22:20", "Daily sleep value should be found");
console.assert(calculateSleepHours("22:00", "06:30") === "8h 30m", "Sleep duration across midnight should be calculated correctly");
console.assert(calculateSleepHours("23:15", "07:00") === "7h 45m", "Sleep duration should include minutes correctly");
console.assert(countEarnedStickers([{ ...createTask(300, PEOPLE[1], "Sleep win"), bedTime: "23:00" }], PEOPLE[1], todayISO) === 1, "One on-time day should count as one sticker");
console.assert(calculateAvailableCoffeeRewards(14, 0) === 1, "14 stickers should unlock one coffee");
console.assert(calculateAvailableCoffeeRewards(28, 0) === 2, "28 stickers should unlock two coffees");
console.assert(calculateAvailableCoffeeRewards(40, 0) === 2, "Monthly coffee rewards should be capped at two");
console.assert(calculateAvailableCoffeeRewards(14, 1) === 0, "Availed coffee should reduce available rewards");
console.assert(calculateStickerProgress(13, 0) === 13, "13 stickers should show 13/14 progress");
console.assert(calculateStickerProgress(15, 1) === 1, "After availing one coffee, progress should restart from leftover stickers");
console.assert(calculateStickerProgress(28, 2) === 14, "After two coffees, monthly progress should show complete/limit reached");
console.assert(currentMonthKey.length === 7, "Month key should be YYYY-MM");
console.assert(countLateNightsByDay([{ ...createTask(400, PEOPLE[1], "Late 1"), bedTime: "23:30" }, { ...createTask(401, PEOPLE[1], "Late 2"), bedTime: "23:45" }], todayISO) === 1, "Late nights should count once per day");

function SimpleCard({ className = "", children }) {
  return <div className={`rounded-2xl shadow-lg ${className}`}>{children}</div>;
}

function SimpleButton({ children, onClick, variant = "solid", className = "" }) {
  const variantClass =
    variant === "outline"
      ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
      : "bg-slate-900 text-white hover:bg-slate-800";

  return (
    <button type="button" onClick={onClick} className={`rounded-xl px-4 py-2 font-semibold transition ${variantClass} ${className}`}>
      {children}
    </button>
  );
}

function TaskRow({ task, confirmDeleteId, setConfirmDeleteId, onToggle, onDelete }) {
  return (
    <div className="flex items-center gap-3 bg-white/75 rounded-xl px-3 py-2 shadow-sm">
      <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} className="h-5 w-5 accent-slate-900" />
      <span className={`flex-1 ${task.done ? "line-through opacity-60" : ""}`}>{task.task}</span>

      {confirmDeleteId === task.id ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onDelete(task.id);
              setConfirmDeleteId(null);
            }}
            className="rounded-lg px-2 py-1 text-sm font-semibold text-white bg-red-600 hover:bg-red-700"
          >
            Sure?
          </button>
          <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-600 hover:bg-slate-100">
            No
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmDeleteId(task.id)} className="rounded-lg px-2 py-1 text-sm font-semibold text-red-600 hover:bg-red-50" aria-label={`Delete task: ${task.task}`}>
          Delete
        </button>
      )}
    </div>
  );
}

function MoneyTracker({ label, emoji, total, amountKey, flagKey, onUpdateMeta, title }) {
  const [draftAmount, setDraftAmount] = useState("");
  const [choice, setChoice] = useState("no");
  const [saved, setSaved] = useState(false);

  function saveAmount() {
    onUpdateMeta(title, {
      [flagKey]: choice === "yes",
      [amountKey]: choice === "yes" ? Number(draftAmount || 0) : 0,
    });
    setSaved(true);
  }

  return (
    <div className="bg-white/75 rounded-xl p-3 space-y-2 shadow-sm">
      <div className="font-semibold">
        {emoji} {label}
      </div>
      <select
        className="w-full rounded-lg border border-slate-300 p-2 bg-white"
        value={choice}
        onChange={(event) => {
          setChoice(event.target.value);
          setSaved(false);
        }}
      >
        <option value="no">No</option>
        <option value="yes">Yes</option>
      </select>
      <input
        className="w-full rounded-lg border border-slate-300 p-2"
        placeholder="Money spent ₹"
        type="number"
        min="0"
        value={draftAmount}
        disabled={choice === "no"}
        onChange={(event) => {
          setDraftAmount(event.target.value);
          setSaved(false);
        }}
      />
      <button
        type="button"
        onClick={saveAmount}
        className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Save amount
      </button>
      {saved ? <p className="text-sm font-semibold text-green-700">Saved</p> : null}
      <p className="text-sm opacity-70">Your monthly total: ₹{total}</p>
    </div>
  );
}

function RewardProgress({ stickerCount, coffeesAvailed, onAvail }) {
  const progress = calculateStickerProgress(stickerCount, coffeesAvailed);
  const availableRewards = calculateAvailableCoffeeRewards(stickerCount, coffeesAvailed);
  const percent = Math.min((progress / STICKERS_PER_COFFEE) * 100, 100);
  const monthlyLimitReached = coffeesAvailed >= MAX_COFFEES_PER_MONTH;

  return (
    <div className="bg-white/80 rounded-2xl p-4 space-y-3 shadow-sm border border-pink-100 md:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-bold">☕ Free Coffee Progress</div>
          <p className="text-sm text-slate-600">14 stickers = 1 free coffee · max 2/month · no carry-forward</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold">{progress}/{STICKERS_PER_COFFEE}</p>
          <p className="text-xs text-slate-500">Current bar</p>
        </div>
      </div>

      <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden">
        <div className="h-full rounded-full bg-pink-500 transition-all" style={{ width: `${percent}%` }} />
      </div>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <p className="text-sm text-slate-600">
          Stickers this month: <b>{stickerCount}</b> · Coffees availed: <b>{coffeesAvailed}/{MAX_COFFEES_PER_MONTH}</b>
        </p>
        {availableRewards > 0 && !monthlyLimitReached ? (
          <button type="button" onClick={onAvail} className="rounded-xl bg-pink-600 px-4 py-2 text-sm font-bold text-white hover:bg-pink-700">
            Avail Coffee
          </button>
        ) : (
          <span className="text-sm font-semibold text-slate-500">
            {monthlyLimitReached ? "Monthly limit reached" : `${STICKERS_PER_COFFEE - progress} stickers to next coffee`}
          </span>
        )}
      </div>
    </div>
  );
}

function JahnviTools({ latestFeeling, feelingStyle, latestBedTime, latestSticker, latestSleepTime, latestWakeTime, onUpdateMeta, title }) {
  const [draftBedTime, setDraftBedTime] = useState(latestBedTime);
  const [draftSticker, setDraftSticker] = useState(latestSticker);
  const [draftFeeling, setDraftFeeling] = useState(latestFeeling);
  const [draftSleep, setDraftSleep] = useState(latestSleepTime);
  const [draftWake, setDraftWake] = useState(latestWakeTime);
  const [savedSleep, setSavedSleep] = useState(false);
  const [savedFeeling, setSavedFeeling] = useState(false);
  const [savedRoutine, setSavedRoutine] = useState(false);

  const draftFeelingStyle = getFeelingStyle(draftFeeling);
  const stickerAllowed = isOnTime(draftBedTime);

  function saveSleepCheck() {
    onUpdateMeta(title, {
      bedTime: draftBedTime,
      sticker: stickerAllowed ? draftSticker : "",
    });
    setSavedSleep(true);
  }

  function saveFeeling() {
    onUpdateMeta(title, { feeling: draftFeeling });
    setSavedFeeling(true);
  }

  function saveRoutine() {
    onUpdateMeta(title, {
      sleepTime: draftSleep,
      wakeTime: draftWake,
    });
    setSavedRoutine(true);
  }

  return (
    <>
      <div className={`rounded-xl p-3 space-y-2 shadow-sm ${draftFeelingStyle.box}`}>
        <div className={`font-semibold ${draftFeelingStyle.text}`}>😊 Feeling-o-meter</div>
        <input
          type="range"
          min="1"
          max="10"
          value={draftFeeling}
          onChange={(event) => {
            setDraftFeeling(Number(event.target.value));
            setSavedFeeling(false);
          }}
          className="w-full"
        />
        <div className={`text-sm ${draftFeelingStyle.text}`}>
          Current: {draftFeeling} / 10 · {draftFeelingStyle.label}
        </div>
        <button
          type="button"
          onClick={saveFeeling}
          className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Save Feeling
        </button>
        {savedFeeling ? <p className="text-sm font-semibold text-green-700">Saved</p> : null}
      </div>

      <div className="bg-white/75 rounded-xl p-3 space-y-2 shadow-sm">
        <div className="font-semibold">🌙 Harnoor Sleep Check</div>
        <input
          className={`w-full rounded-lg border p-2 ${isLate(draftBedTime) ? "border-red-500 bg-red-50" : "border-slate-300"}`}
          type="time"
          value={draftBedTime}
          onChange={(event) => {
            setDraftBedTime(event.target.value);
            setSavedSleep(false);
          }}
        />
        <select
          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
          value={draftSticker}
          onChange={(event) => {
            setDraftSticker(event.target.value);
            setSavedSleep(false);
          }}
          disabled={!stickerAllowed}
        >
          {STICKERS.map((sticker) => (
            <option key={sticker} value={sticker}>
              {sticker}
            </option>
          ))}
        </select>
        <p className="text-sm opacity-70">Sticker only counts if Harnoor sleeps at or before 11:00 PM.</p>
        {!stickerAllowed && draftBedTime ? <p className="text-sm font-semibold text-red-600">No sticker earned today.</p> : null}
        <button
          type="button"
          onClick={saveSleepCheck}
          className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Save Sleep Check
        </button>
        {savedSleep ? <p className="text-sm font-semibold text-green-700">Saved</p> : null}
      </div>

      <div className="bg-white/75 rounded-xl p-3 space-y-2 shadow-sm">
        <div className="font-semibold">🛌 Jahnvi's Sleep / Wake</div>
        <label className="block text-sm opacity-70">Her sleep time</label>
        <input
          type="time"
          value={draftSleep}
          onChange={(event) => {
            setDraftSleep(event.target.value);
            setSavedRoutine(false);
          }}
          className="w-full rounded-lg border border-slate-300 p-2"
        />
        <label className="block text-sm opacity-70">Her wake time</label>
        <input
          type="time"
          value={draftWake}
          onChange={(event) => {
            setDraftWake(event.target.value);
            setSavedRoutine(false);
          }}
          className="w-full rounded-lg border border-slate-300 p-2"
        />
        <button
          type="button"
          onClick={saveRoutine}
          className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Save Sleep / Wake
        </button>
        {savedRoutine ? <p className="text-sm font-semibold text-green-700">Saved</p> : null}
      </div>
    </>
  );
}

function PersonPanel({ title, bg, tasks, onToggle, onAdd, onDelete, onUpdateMeta, stickerCount, coffeesAvailed, onAvailCoffee }) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const completed = tasks.filter((task) => task.done).length;
  const total = tasks.length;
  const coffeeTotal = calculateCoffeeTotal(tasks);
  const junkFoodTotal = calculateJunkFoodTotal(tasks);
  const latestSticker = [...tasks].reverse().find((task) => task.sticker)?.sticker || "⭐";
  const latestBedTime = [...tasks].reverse().find((task) => task.bedTime)?.bedTime || "";
  const latestFeeling = [...tasks].reverse().find((task) => task.feeling !== undefined)?.feeling ?? 5;
  const latestSleepTime = [...tasks].reverse().find((task) => task.sleepTime)?.sleepTime || "";
  const latestWakeTime = [...tasks].reverse().find((task) => task.wakeTime)?.wakeTime || "";
  const feelingStyle = getFeelingStyle(latestFeeling);
  const showJahnviOnlyTools = title === PEOPLE[1];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <SimpleCard className={`${bg} border border-white/70`}>
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">{title}</h2>
              <p className="text-sm opacity-70">{new Date().toDateString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm opacity-70">Done</p>
              <p className="text-xl font-bold">
                {completed}/{total}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold">✅ Tasks Today</div>
            {tasks.length === 0 ? (
              <div className="rounded-xl bg-white/70 px-3 py-4 text-sm text-slate-500 shadow-sm">No tasks added yet.</div>
            ) : (
              tasks.map((task) => <TaskRow key={task.id} task={task} confirmDeleteId={confirmDeleteId} setConfirmDeleteId={setConfirmDeleteId} onToggle={onToggle} onDelete={onDelete} />)
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <MoneyTracker label="Cafe coffee?" emoji="☕" total={coffeeTotal} amountKey="money" flagKey="coffee" onUpdateMeta={onUpdateMeta} title={title} />
            <MoneyTracker label="Junk food?" emoji="🍔" total={junkFoodTotal} amountKey="junkMoney" flagKey="junkFood" onUpdateMeta={onUpdateMeta} title={title} />

            {showJahnviOnlyTools ? (
              <>
                <RewardProgress stickerCount={stickerCount} coffeesAvailed={coffeesAvailed} onAvail={onAvailCoffee} />
                <JahnviTools
                  latestFeeling={latestFeeling}
                  feelingStyle={feelingStyle}
                  latestBedTime={latestBedTime}
                  latestSticker={latestSticker}
                  latestSleepTime={latestSleepTime}
                  latestWakeTime={latestWakeTime}
                  onUpdateMeta={onUpdateMeta}
                  title={title}
                />
              </>
            ) : null}
          </div>

          <SimpleButton onClick={() => onAdd(title)} className="w-full">
            ＋ Add new task
          </SimpleButton>
        </div>
      </SimpleCard>
    </motion.div>
  );
}

export default function AccountabilityAppPrototype() {
  const [tasks, setTasks] = useState(starterTasks);
  const [newTask, setNewTask] = useState("");
  const [addingFor, setAddingFor] = useState(null);
  const [coffeeRewardState, setCoffeeRewardState] = useState({
    monthKey: currentMonthKey,
    coffeesAvailed: 0,
  });

  const coffeesAvailed = coffeeRewardState.monthKey === currentMonthKey ? coffeeRewardState.coffeesAvailed : 0;

  const todayTasks = useMemo(() => tasks.filter((task) => task.date === todayISO), [tasks]);
  const monthlyTasks = useMemo(() => getMonthlyTasks(tasks, todayISO), [tasks]);
  const firstPersonTasks = useMemo(() => getTasksForPerson(tasks, PEOPLE[0], todayISO), [tasks]);
  const secondPersonTasks = useMemo(() => getTasksForPerson(tasks, PEOPLE[1], todayISO), [tasks]);
  const monthlyDays = useMemo(() => Array.from({ length: 31 }, (_, index) => index + 1), []);

  function toggleTask(id) {
    setTasks((previousTasks) => previousTasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  }

  function startAdd(person) {
    setAddingFor(person);
    setNewTask("");
  }

  function saveTask() {
    if (!newTask.trim() || !addingFor) return;
    setTasks((previousTasks) => [...previousTasks, createTask(Date.now(), addingFor, newTask.trim())]);
    setAddingFor(null);
    setNewTask("");
  }

  function deleteTask(id) {
    setTasks((previousTasks) => deleteTaskById(previousTasks, id));
  }

  function updateMeta(person, patch) {
    setTasks((previousTasks) => previousTasks.map((task) => (task.person === person && task.date === todayISO ? { ...task, ...patch } : task)));
  }

  const jahnviStickerCount = countEarnedStickers(tasks, PEOPLE[1], todayISO);

  function availCoffee() {
    const availableRewards = calculateAvailableCoffeeRewards(jahnviStickerCount, coffeesAvailed);
    if (availableRewards <= 0 || coffeesAvailed >= MAX_COFFEES_PER_MONTH) return;
    setCoffeeRewardState({
      monthKey: currentMonthKey,
      coffeesAvailed: Math.min(coffeesAvailed + 1, MAX_COFFEES_PER_MONTH),
    });
  }

  const harnoorCoffeeTotal = calculatePersonMoneyTotal(monthlyTasks, PEOPLE[0], "money");
  const jahnviCoffeeTotal = calculatePersonMoneyTotal(monthlyTasks, PEOPLE[1], "money");
  const harnoorJunkTotal = calculatePersonMoneyTotal(monthlyTasks, PEOPLE[0], "junkMoney");
  const jahnviJunkTotal = calculatePersonMoneyTotal(monthlyTasks, PEOPLE[1], "junkMoney");
  const lateWarnings = countLateNightsByDay(monthlyTasks, todayISO);
  const currentDay = new Date().getDate();

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8 text-slate-900">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Strict Accountability</h1>
            <p className="text-slate-600">Daily tasks, cafe spending, sleep discipline, and monthly checks.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-center">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Harnoor</p>
              <p className="text-sm text-slate-500">Coffee: ₹{harnoorCoffeeTotal}</p>
              <p className="text-sm text-slate-500">Junk: ₹{harnoorJunkTotal}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Jahnvi</p>
              <p className="text-sm text-slate-500">Coffee: ₹{jahnviCoffeeTotal}</p>
              <p className="text-sm text-slate-500">Junk: ₹{jahnviJunkTotal}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 gap-3 text-center">
            <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Late nights</p>
              <p className="font-bold">{lateWarnings}</p>
            </div>
            <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Today</p>
              <p className="font-bold">
                {todayTasks.filter((task) => task.done).length}/{todayTasks.length}
              </p>
            </div>
          </div>
        </header>

        {addingFor ? (
          <SimpleCard className="bg-white border border-slate-200">
            <div className="p-4 flex flex-col md:flex-row gap-3">
              <input className="flex-1 rounded-xl border border-slate-300 p-3" placeholder={`New task for ${addingFor}`} value={newTask} onChange={(event) => setNewTask(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveTask(); }} />
              <SimpleButton onClick={saveTask}>Save Task</SimpleButton>
              <SimpleButton variant="outline" onClick={() => setAddingFor(null)}>Cancel</SimpleButton>
            </div>
          </SimpleCard>
        ) : null}

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <PersonPanel title={PEOPLE[0]} bg="bg-blue-100" tasks={firstPersonTasks} onToggle={toggleTask} onAdd={startAdd} onDelete={deleteTask} onUpdateMeta={updateMeta} stickerCount={0} coffeesAvailed={0} onAvailCoffee={() => {}} />
          <PersonPanel title={PEOPLE[1]} bg="bg-pink-100" tasks={secondPersonTasks} onToggle={toggleTask} onAdd={startAdd} onDelete={deleteTask} onUpdateMeta={updateMeta} stickerCount={jahnviStickerCount} coffeesAvailed={coffeesAvailed} onAvailCoffee={availCoffee} />
        </main>

        <SimpleCard className="bg-white border border-slate-200">
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">📅</span>
              <h2 className="text-xl font-bold">Monthly Calendar</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-center border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 text-left">Person</th>
                    {monthlyDays.map((day) => <th key={day} className="p-2 text-xs text-slate-500">{day}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {PEOPLE.map((person) => (
                    <tr key={person} className="border-t border-slate-200">
                      <td className="p-2 text-left font-semibold">{person}</td>
                      {monthlyDays.map((day) => {
                        const sticker = getStickerForDay(tasks, person, day, todayISO);
                        const hasDone = day === currentDay && tasks.some((task) => task.person === person && task.done);
                        const mark = sticker || (hasDone ? "✅" : day <= currentDay ? "❌" : "");

                        return <td key={day} className="p-2">{mark}</td>;
                      })}
                    </tr>
                  ))}

                  <tr className="border-t border-slate-200">
                    <td className="p-2 text-left font-semibold">Jahnvi's- Mood Tracker</td>
                    {monthlyDays.map((day) => {
                      const val = getDailyValue(tasks, PEOPLE[1], day, todayISO, "feeling");
                      return <td key={day} className="p-2 text-xs">{val || ""}</td>;
                    })}
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="p-2 text-left font-semibold">Jahnvi's Sleep Hours</td>
                    {monthlyDays.map((day) => {
                      const val = getDailySleepSummary(tasks, PEOPLE[1], day, todayISO);
                      return <td key={day} className="p-2 text-xs whitespace-nowrap">{val}</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </SimpleCard>

        <SimpleCard className="bg-white border border-slate-200">
          <div className="p-4 flex items-center gap-3 text-slate-600">
            <span className="text-xl">🏆</span>
            <p>This is a prototype. Next step: connect it to Google Sheets so both of you can use the same live data.</p>
          </div>
        </SimpleCard>
      </div>
    </div>
  );
}
