import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/connection';
import { Team, TeamMember, CreateTeamInput, AddTeamMemberInput } from '../types/enterprise';
import { logger } from '../utils/logger';

export function createTeam(input: CreateTeamInput): Team {
  const db = getDatabase();
  const id = uuidv4();

  db.prepare('INSERT INTO teams (id, name, owner_id) VALUES (?, ?, ?)').run(id, input.name, input.owner_id);

  // Add owner as team member with 'owner' role
  const memberId = uuidv4();
  db.prepare('INSERT INTO team_members (id, team_id, user_id, role) VALUES (?, ?, ?, ?)').run(
    memberId, id, input.owner_id, 'owner'
  );

  logger.info(`Team created: ${input.name} by user ${input.owner_id}`);
  return db.prepare('SELECT * FROM teams WHERE id = ?').get(id) as Team;
}

export function addTeamMember(input: AddTeamMemberInput): TeamMember {
  const db = getDatabase();

  // Check if already a member
  const existing = db.prepare(
    'SELECT id FROM team_members WHERE team_id = ? AND user_id = ?'
  ).get(input.team_id, input.user_id);

  if (existing) {
    throw new Error('User is already a member of this team.');
  }

  const id = uuidv4();
  db.prepare('INSERT INTO team_members (id, team_id, user_id, role) VALUES (?, ?, ?, ?)').run(
    id, input.team_id, input.user_id, input.role || 'member'
  );

  logger.info(`User ${input.user_id} added to team ${input.team_id}`);
  return db.prepare('SELECT * FROM team_members WHERE id = ?').get(id) as TeamMember;
}

export function removeTeamMember(teamId: string, userId: string): boolean {
  const db = getDatabase();
  const result = db.prepare(
    'DELETE FROM team_members WHERE team_id = ? AND user_id = ? AND role != ?'
  ).run(teamId, userId, 'owner');
  return result.changes > 0;
}

export function getTeamMembers(teamId: string): TeamMember[] {
  const db = getDatabase();
  return db.prepare(
    'SELECT * FROM team_members WHERE team_id = ? ORDER BY created_at ASC'
  ).all(teamId) as TeamMember[];
}

export function getUserTeams(userId: string): Team[] {
  const db = getDatabase();
  return db.prepare(`
    SELECT t.* FROM teams t
    JOIN team_members tm ON t.id = tm.team_id
    WHERE tm.user_id = ?
    ORDER BY t.created_at DESC
  `).all(userId) as Team[];
}

export function getTeamById(teamId: string): Team | null {
  const db = getDatabase();
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId) as Team | undefined;
  return team || null;
}

export function deleteTeam(teamId: string, ownerId: string): boolean {
  const db = getDatabase();
  // Only owner can delete
  const team = db.prepare('SELECT * FROM teams WHERE id = ? AND owner_id = ?').get(teamId, ownerId) as Team | undefined;
  if (!team) return false;

  db.prepare('DELETE FROM team_members WHERE team_id = ?').run(teamId);
  db.prepare('DELETE FROM teams WHERE id = ?').run(teamId);
  logger.info(`Team deleted: ${teamId}`);
  return true;
}

export function isTeamMember(teamId: string, userId: string): boolean {
  const db = getDatabase();
  const member = db.prepare(
    'SELECT id FROM team_members WHERE team_id = ? AND user_id = ?'
  ).get(teamId, userId);
  return !!member;
}

export function getTeamMemberRole(teamId: string, userId: string): string | null {
  const db = getDatabase();
  const member = db.prepare(
    'SELECT role FROM team_members WHERE team_id = ? AND user_id = ?'
  ).get(teamId, userId) as { role: string } | undefined;
  return member?.role || null;
}
