import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { orgDescription, orgSize, dataTypes, processingActivities, dpoExists } = await req.json();

    if (!orgDescription) {
      return NextResponse.json({ error: 'Organization description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    const prompt = `You are an expert GDPR data protection and privacy compliance consultant. Generate a comprehensive GDPR Data Subject Request (DSR) workflow for the following organization.

ORGANIZATION: ${orgDescription}
SIZE: ${orgSize}
DPO STATUS: ${dpoExists}
DATA TYPES HELD: ${dataTypes || 'Not specified'}
PROCESSING ACTIVITIES: ${processingActivities || 'Not specified'}

Generate a complete GDPR DSR workflow covering ALL four rights under GDPR Articles 15-21:

## 1. DSR INTAKE & VERIFICATION WORKFLOW
- How requests are received (email, web form, phone)
- Identity verification requirements — what steps to verify the requester is who they claim to be (Article 12(6))
- DPO / privacy team assignment
- Acknowledgment to the data subject within 3 days (Article 12(1))
- Catalog the data types: ${dataTypes || 'as described'} to understand what to search
- Search across systems: CRM, marketing platforms, analytics, HR systems, support tickets, financial systems

## 2. RIGHT TO ACCESS (Article 15) — WORKFLOW
- What to include: all personal data held, purposes of processing, categories of data, recipients, retention periods, rights, source of data, automated decision-making info
- Response format options (Article 15(3) — copy of data must be provided free of charge)
- Timeline: 1 month (extendable to 2 months for complex requests — Article 12(3))
- Workflow steps with specific actions for each data type

## 3. RIGHT TO RECTIFICATION (Article 16) — WORKFLOW
- How to handle requests to correct inaccurate data
- Notification to recipients of the corrected data
- Timeline: same as access

## 4. RIGHT TO ERASURE (Article 17) — "RIGHT TO BE FORGOTTEN" — WORKFLOW
- When erasure applies: consent withdrawn, object to processing, data unlawfully processed
- Exceptions (Article 17(3)): legal obligation, establishment/exercise of legal claims, public interest, archiving purposes
- For each data type in ${dataTypes}, specific guidance on:
  - How to delete (hard delete vs. anonymize)
  - Third-party propagation (marketing platforms, analytics, data warehouses)
  - Backup retention
  - Legal hold procedures before deletion
- Workflow steps with timeline

## 5. RIGHT TO DATA PORTABILITY (Article 20) — WORKFLOW
- Applies only to: data provided by the data subject, based on consent or contract
- Format requirements: machine-readable (JSON, CSV, XML)
- Whether to provide directly or transmit to another controller
- Workflow steps

## 6. RIGHT TO OBJECT (Article 21) — WORKFLOW
- Objection to processing based on legitimate interests or public task
- How to assess balancing test
- What to do if objection is upheld vs. rejected
- Special case: objection to direct marketing (Article 21(3)) — MUST always be upheld

## 7. REQUEST TRACKING & DOCUMENTATION
- DSR register: what to record for each request
- Audit trail requirements
- Handling cross-border requests (lead SA concept under GDPR one-stop-shop)

## 8. HANDLING COMPLEX / DENIED REQUESTS
- When to extend the timeline
- When to charge a fee (only for manifestly unfounded or excessive requests — Article 12(5))
- How to refuse or partially fulfill
- Escalation to DPO / legal counsel
- Right to lodge complaint with supervisory authority (Article 77)

## 9. AUTOMATED DECISION-MAKING / PROFILING (Article 22)
- If your organization does automated decision-making: specific safeguards and right to human intervention
- How to handle objections to automated decisions

## 10. COMPLIANCE DEADLINES & ESCALATION MATRIX
Summary table: Right | Acknowledgment | Response | Extension (if needed)

Format this as a practical, step-by-step workflow with checklists. Include any relevant templates for acknowledgment letters and response letters.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are a senior GDPR compliance consultant and data protection expert. Generate thorough, operationally practical GDPR DSR workflows. Reference specific GDPR articles accurately. Always address the "right to be forgotten" exceptions carefully. Note Article 22 automated decision-making requirements.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.6,
      max_tokens: 4000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('GDPR DSR workflow generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
