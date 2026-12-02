export async function* readSseData(response) {
  const decoder = new TextDecoder();
  let buffer = '';
  let eventData = [];
  const dispatch = () => {
    const value = eventData.join('\n');
    eventData = [];
    return value && value !== '[DONE]' ? value : '';
  };
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let index;
    while ((index = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, index).replace(/\r$/, '');
      buffer = buffer.slice(index + 1);
      if (!line) {
        const value = dispatch();
        if (value) yield value;
      } else if (line.startsWith('data:')) eventData.push(line.slice(5).trimStart());
    }
  }
  buffer += decoder.decode();
  if (buffer.startsWith('data:')) eventData.push(buffer.slice(5).trimStart());
  const value = dispatch();
  if (value) yield value;
}

export async function* readSseJson(response) {
  for await (const data of readSseData(response)) {
    try { yield JSON.parse(data); } catch { /* ignore les événements incomplets */ }
  }
}
