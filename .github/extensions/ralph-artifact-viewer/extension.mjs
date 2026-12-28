import http from 'node:http';
import declaration from './extension.json' with { type: 'json' };
import { CanvasError, createCanvas, joinSession } from '@github/copilot-sdk/extension';
import { createCanvasServer } from './server.mjs';

const instances = new Map();

function validateOpenInput(input) {
  if (input == null) return {};
  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new CanvasError('invalid-input', 'Canvas input must be an object.');
  }
  if (input.workspaceRoot !== undefined && typeof input.workspaceRoot !== 'string') {
    throw new CanvasError('invalid-input', 'workspaceRoot must be a string.');
  }
  return input;
}

async function openCanvas({ instanceId, input }) {
  const validInput = validateOpenInput(input);
  const existing = instances.get(instanceId);
  if (existing) {
    if (validInput.workspaceRoot) existing.setWorkspace(validInput.workspaceRoot);
    return existing.url;
  }

  const server = await createCanvasServer({
    instanceId,
    workspaceRoot: validInput.workspaceRoot,
  });
  instances.set(instanceId, server);
  return server.url;
}

async function closeCanvas({ instanceId }) {
  const server = instances.get(instanceId);
  if (server) {
    await server.close();
    instances.delete(instanceId);
  }
}

async function getInstance(instanceId) {
  const server = instances.get(instanceId);
  if (!server) {
    throw new CanvasError('not-open', 'Open the Project Artifacts canvas before calling this action.');
  }
  return server;
}

const actionHandlers = {
  refresh: async ({ instanceId }) => (await getInstance(instanceId)).refresh(),
  add_reference: async ({ instanceId, input }) => (await getInstance(instanceId)).addReference(input),
  remove_reference: async ({ instanceId, input }) => (await getInstance(instanceId)).removeReference(input.id),
};

await joinSession({
  canvases: declaration.canvases.map((canvas) =>
    createCanvas({
      ...canvas,
      actions: canvas.actions.map((action) => ({
        ...action,
        handler: actionHandlers[action.name],
      })),
      open: openCanvas,
      onClose: closeCanvas,
    }),
  ),
});
