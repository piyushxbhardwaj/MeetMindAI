import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env';
import { IMeeting, IMeetingAnalysis, ITranscriptLine, IInsight, IActionItemInsight } from '../models/meeting.model';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';

export class AIService {
  private genAI?: GoogleGenerativeAI;

  constructor() {
    if (env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'mock_gemini_key_for_testing') {
      this.genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    }
  }

  public async analyzeMeeting(meeting: IMeeting): Promise<IMeetingAnalysis> {
    const transcript = meeting.transcript;
    const participants = meeting.participants;

    logger.info(`Analyzing meeting transcript for ID: ${meeting._id}`);

    // If we're using a mock key or testing, return mock data grounded in the transcript
    if (!this.genAI) {
      logger.info('Using mock AI analysis due to missing or mock GEMINI_API_KEY');
      return this.generateMockAnalysis(transcript, participants);
    }

    try {
      // 1. Format the transcript for the model
      const formattedTranscript = transcript
        .map((line) => `[${line.timestamp}] ${line.speaker}: ${line.text}`)
        .join('\n');

      const model = this.genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
        }
      });

      const systemInstruction = `You are a meeting intelligence AI. Your task is to analyze the meeting transcript and extract:
1. Summary (key bullet points explaining the meeting flow)
2. Decisions (concrete decisions agreed upon)
3. Action Items (actionable tasks assigned to participants)
4. Follow-up Suggestions (suggestions for next steps or subsequent discussions)

CRITICAL RULES (GROUNDING & CITATIONS):
- You must ONLY use information explicitly stated in the transcript.
- Do NOT hallucinate. Do NOT invent decisions, action items, or attendees.
- Every insight must have an exact citation mapping back to a timestamp in the transcript.
- For action items, map the assignee to their email from this participant list: [${participants.join(', ')}]. If you cannot identify the email, set 'assignee' to null.
- Example JSON response format:
{
  "summary": [{"text": "Alice suggested moving the launch to next Friday.", "citations": [{"timestamp": "00:10"}]}],
  "decisions": [],
  "actionItems": [{"text": "Prepare the slide deck", "assignee": "alice@example.com", "citations": [{"timestamp": "02:15"}]}],
  "followUpSuggestions": []
}`;

      const prompt = `Here is the meeting participant list: ${participants.join(', ')}\n\nHere is the transcript:\n${formattedTranscript}\n\nPerform the analysis.`;

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        systemInstruction: systemInstruction,
      });

      const responseText = result.response.text();
      logger.debug('Raw Gemini response text: ' + responseText);

      const parsedAnalysis = JSON.parse(responseText) as {
        summary: IInsight[];
        decisions: IInsight[];
        actionItems: IActionItemInsight[];
        followUpSuggestions: IInsight[];
      };

      // Validate citations against original transcript timestamps to ensure grounding
      const validatedAnalysis = this.validateAndCleanCitations(parsedAnalysis, transcript);

      return {
        ...validatedAnalysis,
        analyzedAt: new Date(),
      };
    } catch (error: any) {
      logger.error('Gemini analysis failed:', { error });
      throw AppError.internal(`AI meeting analysis failed: ${error.message}`);
    }
  }

  /**
   * Performs validation to ensure that all timestamps returned by Gemini actually exist in the transcript.
   * If a timestamp does not exist, it removes the citation. If an item has no valid citations, it is logged and cleaned.
   */
  public validateAndCleanCitations(
    analysis: {
      summary: IInsight[];
      decisions: IInsight[];
      actionItems: IActionItemInsight[];
      followUpSuggestions: IInsight[];
    },
    transcript: ITranscriptLine[]
  ) {
    const validTimestamps = new Set(transcript.map((line) => line.timestamp));

    const cleanInsights = <T extends IInsight>(insights: T[]): T[] => {
      return insights.map((insight) => {
        const validatedCitations = (insight.citations || []).filter((cit) => {
          const isValid = validTimestamps.has(cit.timestamp);
          if (!isValid) {
            logger.warn(`AI Hallucination warning: Removed invalid timestamp citation "${cit.timestamp}" for text: "${insight.text}"`);
          }
          return isValid;
        });

        return {
          ...insight,
          citations: validatedCitations,
        };
      });
    };

    return {
      summary: cleanInsights(analysis.summary),
      decisions: cleanInsights(analysis.decisions),
      actionItems: cleanInsights(analysis.actionItems),
      followUpSuggestions: cleanInsights(analysis.followUpSuggestions),
    };
  }

  /**
   * Fallback mock analysis generator which scans the transcript to find matches
   * and creates perfectly grounded mock entries for tests/dev mode.
   */
  private generateMockAnalysis(transcript: ITranscriptLine[], participants: string[]): IMeetingAnalysis {
    const summary: IInsight[] = [];
    const decisions: IInsight[] = [];
    const actionItems: IActionItemInsight[] = [];
    const followUpSuggestions: IInsight[] = [];

    // Simple heuristic-based parsing of the transcript
    for (const line of transcript) {
      const lowerText = line.text.toLowerCase();
      const speakerName = line.speaker;
      
      // Match emails for assignee resolution
      const matchedAssignee = participants.find(p => p.toLowerCase().includes(speakerName.toLowerCase())) || participants[0] || null;

      if (lowerText.includes('decide') || lowerText.includes('agree') || lowerText.includes('plan to')) {
        decisions.push({
          text: `Agreed to: "${line.text}"`,
          citations: [{ timestamp: line.timestamp }],
        });
      }

      if (lowerText.includes('will') || lowerText.includes('action') || lowerText.includes('task') || lowerText.includes('prepare') || lowerText.includes('do') || lowerText.includes('set up')) {
        actionItems.push({
          text: line.text,
          assignee: matchedAssignee,
          citations: [{ timestamp: line.timestamp }],
        });
      }

      if (lowerText.includes('follow up') || lowerText.includes('discuss later') || lowerText.includes('schedule')) {
        followUpSuggestions.push({
          text: `Follow up on: "${line.text}"`,
          citations: [{ timestamp: line.timestamp }],
        });
      }
    }

    // Default general summary point if transcript is parsed
    if (transcript.length > 0) {
      summary.push({
        text: `Discussion started by ${transcript[0].speaker}: "${transcript[0].text}"`,
        citations: [{ timestamp: transcript[0].timestamp }],
      });
      if (transcript.length > 1) {
        summary.push({
          text: `Further details discussed regarding: "${transcript[transcript.length - 1].text}"`,
          citations: [{ timestamp: transcript[transcript.length - 1].timestamp }],
        });
      }
    }

    return {
      summary,
      decisions,
      actionItems,
      followUpSuggestions,
      analyzedAt: new Date(),
    };
  }
}
