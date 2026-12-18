import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = asRecord(_input);
  const userId = input.userId;
  const teamId = input.teamId;
  const type = typeof input.type === 'string' ? input.type.trim() : '';
  const minutes = typeof input.minutes === 'number' ? input.minutes : Number(input.minutes);

  if (!validObjectId(userId) || !validObjectId(teamId)) {
    throw httpError(400, 'A valid userId and teamId are required');
  }
  if (!type) throw httpError(400, 'Activity type is required');
  if (!Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'Activity minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = asRecord(_input);
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const mascot = typeof input.mascot === 'string' ? input.mascot.trim() : '';
  const memberIds = Array.isArray(input.members) ? input.members : [];

  if (!name) throw httpError(400, 'Team name is required');
  if (!mascot) throw httpError(400, 'Team mascot is required');
  if (memberIds.some((memberId) => !validObjectId(memberId))) {
    throw httpError(400, 'Every team member must be a valid user ID');
  }

  const members = await User.find({ _id: { $in: memberIds } }).lean();
  if (members.length !== memberIds.length) {
    throw httpError(404, 'One or more team members were not found');
  }

  return Team.create({
    name,
    mascot,
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const [teams, activities] = await Promise.all([
    Team.find().lean(),
    Activity.find().lean(),
  ]);
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const email = _userEmail.trim().toLowerCase();
  const user = await User.findOne({ email }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityType = recentActivity?.type?.toLowerCase() ?? '';
  const activityFocusByType: Record<string, string> = {
    run: 'endurance',
    cycle: 'cardio',
    strength: 'strength',
    walk: 'mobility',
  };
  const activityFocus = activityFocusByType[activityType] ?? activityType;
  const goal = typeof user.fitnessGoal === 'string' ? user.fitnessGoal.toLowerCase() : '';
  const requestedFocuses = [goal, activityFocus, activityType].filter(Boolean);

  const workouts = await Workout.find().lean();
  const workout = workouts.find((item) => requestedFocuses.includes(item.focus.toLowerCase()))
    ?? workouts[0];
  if (!workout) return [];

  const reasonBasis = goal && workout.focus.toLowerCase() === goal
    ? `matches your ${goal} fitness goal`
    : activityType
      ? `matches your recent ${activityType} activity`
      : 'matches your activity profile';

  return [{
    ...workout,
    reason: `Recommended because it ${reasonBasis}.`,
  }];
}

export { User };
