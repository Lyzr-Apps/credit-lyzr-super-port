import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/calculate
 * Specialized endpoint for credit calculator calculations
 *
 * This route handles architecture cost calculations by calling the Manager Agent
 * with properly formatted input parameters.
 *
 * REQUEST BODY:
 * {
 *   problemStatement: string (required) - Description of the use case
 *   modelTier: 'gpt-5' | 'gpt-5-mini' | 'gpt-5-nano' (required)
 *   monthlySessions: number (required) - 100-10,000 sessions per month
 * }
 *
 * RESPONSE:
 * {
 *   status: 'success' | 'error',
 *   result?: {
 *     architecture?: {...},
 *     cost_breakdown?: {...},
 *     token_estimate?: {...},
 *     recommendations?: string[],
 *     model_comparison?: {...}
 *   },
 *   message?: string,
 *   error?: string
 * }
 */

const LYZR_API_URL = 'https://agent-prod.studio.lyzr.ai/v3/inference/chat/'
const LYZR_API_KEY = process.env.LYZR_API_KEY
const MANAGER_AGENT_ID = '6945577dd9c1eef9bdbd3ed7'

interface CalculateRequest {
  problemStatement: string
  modelTier: 'gpt-5' | 'gpt-5-mini' | 'gpt-5-nano'
  monthlySessions: number
  user_id?: string
  session_id?: string
}

interface ArchitectureData {
  agent_pattern?: string
  num_agents?: number
  components?: {
    knowledge_bases?: number
    tools?: number
    rai_checks?: number
    memory_sessions?: number
  }
}

interface CostBreakdown {
  agents?: number
  knowledge_bases?: number
  tools?: number
  rai?: number
  memory_sessions?: number
  total_monthly?: number
}

interface TokenEstimate {
  avg_input_tokens?: number
  avg_output_tokens?: number
  monthly_tokens?: number
  breakdown?: {
    agent_interaction?: number
    kb_retrieval?: number
    tool_calls?: number
  }
}

interface ModelComparison {
  gpt5?: number
  gpt5_mini?: number
  gpt5_nano?: number
}

interface CalculateResult {
  architecture?: ArchitectureData
  cost_breakdown?: CostBreakdown
  token_estimate?: TokenEstimate
  recommendations?: string[]
  model_comparison?: ModelComparison
}

interface CalculateResponse {
  status: 'success' | 'error'
  result?: CalculateResult
  message?: string
  error?: string
}

/**
 * Validate input parameters
 */
function validateInput(body: any): { valid: boolean; error?: string } {
  if (!body.problemStatement || typeof body.problemStatement !== 'string') {
    return { valid: false, error: 'problemStatement is required and must be a string' }
  }

  if (!body.modelTier || !['gpt-5', 'gpt-5-mini', 'gpt-5-nano'].includes(body.modelTier)) {
    return { valid: false, error: 'modelTier must be one of: gpt-5, gpt-5-mini, gpt-5-nano' }
  }

  if (typeof body.monthlySessions !== 'number' || body.monthlySessions < 100 || body.monthlySessions > 10000) {
    return { valid: false, error: 'monthlySessions must be a number between 100 and 10,000' }
  }

  const problemLength = body.problemStatement.trim().length
  if (problemLength === 0) {
    return { valid: false, error: 'problemStatement cannot be empty' }
  }

  if (problemLength > 1000) {
    return { valid: false, error: 'problemStatement cannot exceed 1,000 characters' }
  }

  return { valid: true }
}

/**
 * Ensure numeric values in the result
 */
function ensureNumeric(obj: any): any {
  if (obj === null || obj === undefined) return obj

  if (typeof obj === 'string') {
    const num = parseFloat(obj)
    return isNaN(num) ? obj : num
  }

  if (typeof obj === 'object') {
    if (Array.isArray(obj)) {
      return obj.map(ensureNumeric)
    }

    const result: any = {}
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const value = obj[key]
        if (typeof value === 'object' && value !== null) {
          result[key] = ensureNumeric(value)
        } else if (typeof value === 'string') {
          const num = parseFloat(value)
          result[key] = isNaN(num) ? value : num
        } else {
          result[key] = value
        }
      }
    }
    return result
  }

  return obj
}

/**
 * Parse JSON response from agent
 */
function parseAgentResponse(response: string): any {
  try {
    // Remove markdown code blocks
    let cleaned = response.replace(/^```(?:json|JSON)?\s*\n?/gm, '').replace(/\n?```\s*$/gm, '').trim()

    // Remove literal escape sequences
    cleaned = cleaned.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')

    // Try direct parse first
    try {
      return JSON.parse(cleaned)
    } catch {
      // Try to extract JSON from text
      const jsonMatch = cleaned.match(/\{[\s\S]*\}|\[[\s\S]*\]/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }
      throw new Error('Could not parse JSON from response')
    }
  } catch (e) {
    console.error('JSON parse error:', e)
    return null
  }
}

/**
 * Format the message for the Manager Agent
 */
function formatAgentMessage(problemStatement: string, modelTier: string, monthlySessions: number): string {
  return `Problem Statement: ${problemStatement.trim()}\nModel Tier: ${modelTier}\nMonthly Sessions: ${monthlySessions}`
}

export async function POST(request: NextRequest) {
  try {
    // Verify API key is configured
    if (!LYZR_API_KEY) {
      console.error('LYZR_API_KEY not configured')
      return NextResponse.json(
        {
          status: 'error',
          error: 'Server configuration error: LYZR_API_KEY not set',
        },
        { status: 500 }
      )
    }

    // Parse request body
    let body: any
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        {
          status: 'error',
          error: 'Invalid JSON in request body',
        },
        { status: 400 }
      )
    }

    // Validate input parameters
    const validation = validateInput(body)
    if (!validation.valid) {
      return NextResponse.json(
        {
          status: 'error',
          error: validation.error,
        },
        { status: 400 }
      )
    }

    const { problemStatement, modelTier, monthlySessions, user_id, session_id } = body as CalculateRequest

    // Format message for agent
    const message = formatAgentMessage(problemStatement, modelTier, monthlySessions)

    // Build agent API payload
    const agentPayload = {
      user_id: user_id || `calculator-user-${Date.now()}`,
      agent_id: MANAGER_AGENT_ID,
      session_id: session_id || `calculator-session-${Date.now()}`,
      message,
    }

    console.log('Calling Manager Agent with payload:', {
      agentId: MANAGER_AGENT_ID,
      message: message.substring(0, 100) + '...',
    })

    // Call Lyzr API with 30-second timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    let agentResponse: Response
    try {
      agentResponse = await fetch(LYZR_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': LYZR_API_KEY,
        },
        body: JSON.stringify(agentPayload),
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timeoutId)
    }

    if (!agentResponse.ok) {
      const errorText = await agentResponse.text()
      console.error(`Agent API error: ${agentResponse.status}`, errorText)

      return NextResponse.json(
        {
          status: 'error',
          error: `Agent API error: ${agentResponse.status}`,
          message: errorText,
        },
        { status: agentResponse.status }
      )
    }

    const agentData = await agentResponse.json()

    // Parse agent response
    let parsedResponse = agentData.response

    if (typeof agentData.response === 'string') {
      const parsed = parseAgentResponse(agentData.response)
      if (parsed) {
        parsedResponse = parsed
      }
    }

    // Extract result from response
    let result: CalculateResult | undefined

    if (parsedResponse && typeof parsedResponse === 'object') {
      // If response has a 'result' field, use that
      if (parsedResponse.result && typeof parsedResponse.result === 'object') {
        result = parsedResponse.result
      }
      // Otherwise treat the entire response as the result
      else {
        result = parsedResponse as CalculateResult
      }

      // Ensure numeric values
      result = ensureNumeric(result) as CalculateResult
    }

    // Build response
    const response: CalculateResponse = {
      status: 'success',
      message: 'Calculation completed successfully',
    }

    if (result) {
      response.result = result
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Calculate API error:', error)

    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    const errorStatus = errorMessage.includes('AbortError') ? 504 : 500

    return NextResponse.json(
      {
        status: 'error',
        error: 'Calculation failed',
        message: errorMessage,
      },
      { status: errorStatus }
    )
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
