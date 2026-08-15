class ChunkingService {
  /**
   * Chunks a resume text logically based on common sections.
   * If a section is too long, it splits it further by paragraphs.
   */
  static chunkText(text, maxChunkSize = 1000) {
    if (!text) return [];

    const chunks = [];
    
    // Normalize newlines
    const normalizedText = text.replace(/\r\n/g, '\n');
    
    // Attempt to split by common resume section headers
    // A simple heuristic: all caps lines or lines starting with common keywords followed by newline
    const sectionHeaders = [
      'SUMMARY', 'EXPERIENCE', 'EDUCATION', 'SKILLS', 
      'PROJECTS', 'CERTIFICATIONS', 'ACHIEVEMENTS', 'LANGUAGES',
      'WORK EXPERIENCE', 'PROFESSIONAL EXPERIENCE', 'TECHNICAL SKILLS'
    ];

    const lines = normalizedText.split('\n');
    let currentChunk = '';

    for (const line of lines) {
      const trimmed = line.trim();
      const isHeader = sectionHeaders.some(h => trimmed.toUpperCase() === h || trimmed.toUpperCase().startsWith(h + ':'));

      if (isHeader && currentChunk.length > 50) {
        chunks.push(currentChunk.trim());
        currentChunk = line + '\n';
      } else {
        currentChunk += line + '\n';
      }

      // If a chunk gets too large, split it anyway to preserve embedding quality
      if (currentChunk.length > maxChunkSize) {
        // Try to split on double newline (paragraph)
        const paragraphs = currentChunk.split('\n\n');
        if (paragraphs.length > 1) {
          const lastPara = paragraphs.pop();
          chunks.push(paragraphs.join('\n\n').trim());
          currentChunk = lastPara + '\n';
        } else {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }

    return chunks.filter(c => c.length > 20); // filter out tiny artifact chunks
  }
}

module.exports = ChunkingService;
