const LIMIT = 12_000;

const clip = (value: string | null, max = 400) => {
    if (!value) return null;
    if (value.length <= max) return value;
    return `${value.slice(0, max)}…`;
};

export const present = (
    data: Record<string, unknown>,
    markdown: string,
    format: 'markdown' | 'json',
) => {
    const text = format === 'json' ? JSON.stringify(data, null, 2) : markdown;
    const body =
        text.length > LIMIT
            ? `${text.slice(0, LIMIT)}\n…truncated. Narrow the query or lower limit.`
            : text;
    return {
        content: [{ type: 'text' as const, text: body }],
        structuredContent: data,
    };
};

export const fail = (message: string) => ({
    isError: true as const,
    content: [{ type: 'text' as const, text: message }],
});

export const clipText = clip;
