import { api } from '../cloud/api';

/** worker/projects.ts. The design (`data`) comes only with a single project, not the list. */
export type ProjectSummary = { id: string; name: string; thumbnail?: string; createdAt: number; updatedAt: number };
export type Project = ProjectSummary & { data: string };
export type ProjectPatch = { name?: string; data?: string; thumbnail?: string };

export const listProjects = async () =>
  (await api<{ projects: ProjectSummary[] }>('/projects')).projects;

export const getProject = async (id: string) =>
  (await api<{ project: Project }>(`/projects/${encodeURIComponent(id)}`)).project;

export const createProject = async (body: { name?: string; data: string; thumbnail?: string }) =>
  (await api<{ project: Project }>('/projects', { method: 'POST', body: JSON.stringify(body) })).project;

/** Autosave and rename. `keepalive` lets a final save finish while the page unloads. */
export const patchProject = async (id: string, patch: ProjectPatch, init: { keepalive?: boolean } = {}) =>
  (await api<{ project: ProjectSummary }>(`/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch), ...init })).project;

export const duplicateProject = async (id: string) =>
  (await api<{ project: ProjectSummary }>(`/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST' })).project;

export const deleteProject = (id: string) =>
  api(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });

/** Pages are separate documents (no client router), so moving between them is a full load */
export const projectUrl = (id: string) => `/p/${id}`;
export const PROJECTS_URL = '/projects';
export const NEW_PROJECT_URL = '/new';
