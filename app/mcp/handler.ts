import type { AuthInfo } from '@modelcontextprotocol/server';
import { createMcpHandler, withMcpAuth } from 'mcp-handler';
import { authenticateAgentToken } from '@/app/lib/api-keys';
import { registerDocketTools } from './register';

const handler = createMcpHandler(registerDocketTools, {
    serverInfo: {
        name: 'docket-mcp-server',
        version: '1.0.0',
    },
    instructions:
        'Docket boards. Call docket_list_projects before creating work so you use a real project id. When a prompt asks to add a task, or a task with steps, call docket_create_task and pass subtasks for the checklist. When a prompt adds a step to a task that already exists, call docket_list_tasks to get the task id, then docket_create_subtask. When a prompt asks to find a task and change it, call docket_list_tasks, then docket_update_task with only the fields that should change, such as status or assignee. Use docket_update_subtask to change one checklist item.',
});

const verifyToken = async (
    _req: Request,
    bearerToken?: string,
): Promise<AuthInfo | undefined> => {
    if (!bearerToken) return undefined;
    const agent = await authenticateAgentToken(bearerToken);
    if (!agent) return undefined;
    return {
        token: bearerToken,
        clientId: agent.userId,
        scopes: ['tasks:read', 'tasks:write'],
        extra: { userId: agent.userId },
    };
};

export const mcpHandler = withMcpAuth(handler, verifyToken, {
    required: true,
    requiredScopes: ['tasks:read', 'tasks:write'],
    resourceMetadataPath: '/.well-known/oauth-protected-resource',
});
