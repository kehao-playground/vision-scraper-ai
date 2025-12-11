export const fetchMarkdownFromJina = async (url: string, apiKey?: string): Promise<string> => {
  if (!url) throw new Error("URL is required");

  // Format URL for Jina Reader
  const jinaUrl = `https://r.jina.ai/${url}`;
  
  const headers: HeadersInit = {
    'Accept': 'text/markdown',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
    headers['X-With-Generated-Alt'] = 'true'; // Request Jina to try generating alt text if possible, though we will enrich it
  }

  try {
    const response = await fetch(jinaUrl, {
      method: 'GET',
      headers: headers,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Jina API Error (${response.status}): ${errorText || response.statusText}`);
    }

    return await response.text();
  } catch (error: any) {
    // Check for common CORS errors or network failures
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
       throw new Error(`CORS or Network Error: Unable to reach Jina AI from this browser environment. The target site might be blocking the request, or Jina's CORS policy is restrictive here. Try pasting Markdown manually.`);
    }
    throw error;
  }
};