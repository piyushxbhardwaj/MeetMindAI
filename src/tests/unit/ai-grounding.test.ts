import { AIService } from '../../ai/ai.service';
import { ITranscriptLine } from '../../models/meeting.model';

describe('AIService - Citation Grounding validation', () => {
  let aiService: AIService;
  let mockTranscript: ITranscriptLine[];

  beforeEach(() => {
    aiService = new AIService();
    mockTranscript = [
      { timestamp: '00:10', speaker: 'Alice', text: 'Let us launch next Friday.' },
      { timestamp: '01:25', speaker: 'Bob', text: 'I will prepare release documentation.' },
    ];
  });

  it('should preserve citations that exist in the transcript', () => {
    const rawAnalysisOutput = {
      summary: [
        {
          text: 'Alice suggested launch next Friday.',
          citations: [{ timestamp: '00:10' }],
        },
      ],
      decisions: [],
      actionItems: [],
      followUpSuggestions: [],
    };

    const result = aiService.validateAndCleanCitations(rawAnalysisOutput, mockTranscript);

    expect(result.summary[0].citations).toHaveLength(1);
    expect(result.summary[0].citations[0].timestamp).toBe('00:10');
  });

  it('should remove citations that do not exist in the transcript (hallucinations)', () => {
    const rawAnalysisOutput = {
      summary: [
        {
          text: 'We agreed to build a dashboard.',
          citations: [{ timestamp: '02:40' }], // Hallucinated timestamp
        },
      ],
      decisions: [],
      actionItems: [],
      followUpSuggestions: [],
    };

    const result = aiService.validateAndCleanCitations(rawAnalysisOutput, mockTranscript);

    // The citation should be stripped out because 02:40 is not in the transcript
    expect(result.summary[0].citations).toHaveLength(0);
  });

  it('should handle mixed valid and invalid citations, preserving only valid ones', () => {
    const rawAnalysisOutput = {
      summary: [
        {
          text: 'Release coordination plans.',
          citations: [{ timestamp: '00:10' }, { timestamp: '99:99' }],
        },
      ],
      decisions: [],
      actionItems: [],
      followUpSuggestions: [],
    };

    const result = aiService.validateAndCleanCitations(rawAnalysisOutput, mockTranscript);

    expect(result.summary[0].citations).toHaveLength(1);
    expect(result.summary[0].citations[0].timestamp).toBe('00:10');
  });
});
