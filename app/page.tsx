'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import {
  CalculatorIcon,
  Download,
  Copy,
  Loader2,
  AlertCircle,
  CheckCircle,
  ChevronDown,
  DollarSign,
  Zap,
  Package,
  TrendingUp,
} from 'lucide-react'

// Type definitions
interface AgentResponse {
  status: 'success' | 'error'
  result?: {
    architecture?: {
      agent_pattern?: string
      num_agents?: number
      components?: {
        knowledge_bases?: number
        tools?: number
        rai_checks?: number
        memory_sessions?: number
      }
    }
    cost_breakdown?: {
      agents?: number
      knowledge_bases?: number
      tools?: number
      rai?: number
      memory_sessions?: number
      total_monthly?: number
    }
    token_estimate?: {
      avg_input_tokens?: number
      avg_output_tokens?: number
      monthly_tokens?: number
      breakdown?: {
        agent_interaction?: number
        kb_retrieval?: number
        tool_calls?: number
      }
    }
    recommendations?: string[]
    model_comparison?: {
      gpt5?: number
      gpt5_mini?: number
      gpt5_nano?: number
    }
  }
  message?: string
  error?: string
}

interface CalculatorState {
  problemStatement: string
  modelTier: 'gpt-5' | 'gpt-5-mini' | 'gpt-5-nano'
  monthlySessions: number
}

const MANAGER_AGENT_ID = '6945577dd9c1eef9bdbd3ed7'

const QUICK_EXAMPLES = [
  'Customer support chatbot with knowledge base and email escalation',
  'HR onboarding assistant with document search and Slack notifications',
  'Sales pipeline analyzer with real-time data sync',
]

const MODEL_PRICING = {
  'gpt-5': { name: 'GPT 5', input: '$0.005', output: '$0.015' },
  'gpt-5-mini': { name: 'GPT 5 Mini', input: '$0.00015', output: '$0.0006' },
  'gpt-5-nano': { name: 'GPT 5 Nano', input: '$0.00003', output: '$0.0001' },
}

export default function CreditCalculatorPage() {
  const [state, setState] = useState<CalculatorState>({
    problemStatement: '',
    modelTier: 'gpt-5-mini',
    monthlySessions: 1000,
  })

  const [response, setResponse] = useState<AgentResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCalculate = async () => {
    if (!state.problemStatement.trim()) {
      setError('Please describe your use case')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: MANAGER_AGENT_ID,
          message: `Calculate credits for: Problem - ${state.problemStatement}, Model - ${state.modelTier}, Monthly Sessions - ${state.monthlySessions}`,
        }),
      })

      const data = await res.json()

      if (data.success && data.response) {
        setResponse(data.response)
      } else {
        setError(data.error || 'Calculation failed')
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopySummary = () => {
    if (!response?.result?.cost_breakdown?.total_monthly) return

    const summary = `
Lyzr Credit Calculator Summary
================================
Problem Statement: ${state.problemStatement}
Model Tier: ${MODEL_PRICING[state.modelTier].name}
Monthly Sessions: ${state.monthlySessions.toLocaleString()}

Total Monthly Cost: $${response.result.cost_breakdown.total_monthly.toFixed(2)}

Cost Breakdown:
- Agents: $${response.result.cost_breakdown.agents?.toFixed(2) || '0.00'}
- Knowledge Bases: $${response.result.cost_breakdown.knowledge_bases?.toFixed(2) || '0.00'}
- Tools: $${response.result.cost_breakdown.tools?.toFixed(2) || '0.00'}
- RAI: $${response.result.cost_breakdown.rai?.toFixed(2) || '0.00'}
- Memory Sessions: $${response.result.cost_breakdown.memory_sessions?.toFixed(2) || '0.00'}
    `.trim()

    navigator.clipboard.writeText(summary)
  }

  const handleLoadExample = (example: string) => {
    setState((prev) => ({ ...prev, problemStatement: example }))
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Header />

      <div className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[2000px] mx-auto px-6 py-4">
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                1
              </div>
              <span>Describe Use Case</span>
            </div>
            <div className="w-12 h-px bg-slate-300" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                2
              </div>
              <span>Configure Settings</span>
            </div>
            <div className="w-12 h-px bg-slate-300" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold">
                3
              </div>
              <span>View Results</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[2000px] mx-auto px-6 py-8">
        <div className="grid grid-cols-5 gap-6">
          <div className="col-span-2">
            <InputPanel
              state={state}
              setState={setState}
              onCalculate={handleCalculate}
              loading={loading}
              onLoadExample={handleLoadExample}
            />
          </div>

          <div className="col-span-3">
            {error && (
              <Alert className="mb-6 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            {loading && <LoadingState />}
            {!loading && response && <ResultsPanel response={response} onCopySummary={handleCopySummary} />}
            {!loading && !response && !error && <EmptyState />}
          </div>
        </div>
      </div>
    </main>
  )
}

function Header() {
  return (
    <header className="bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-[2000px] mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
            <CalculatorIcon className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Lyzr Credit Calculator</h1>
        </div>
        <p className="text-slate-600">Estimate costs for your agent architecture</p>
      </div>
    </header>
  )
}

function InputPanel({
  state,
  setState,
  onCalculate,
  loading,
  onLoadExample,
}: {
  state: CalculatorState
  setState: (fn: (prev: CalculatorState) => CalculatorState) => void
  onCalculate: () => void
  loading: boolean
  onLoadExample: (example: string) => void
}) {
  const charCount = state.problemStatement.length
  const maxChars = 500

  return (
    <div className="space-y-4 sticky top-24">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Describe Your Use Case</CardTitle>
          <CardDescription>Tell us about your agent architecture</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={state.problemStatement}
            onChange={(e) => setState((prev) => ({ ...prev, problemStatement: e.target.value.slice(0, maxChars) }))}
            placeholder="Describe your use case..."
            className="min-h-[120px] resize-none"
            maxLength={maxChars}
          />
          <div className="mt-2 text-sm text-slate-600">
            {charCount} / {maxChars} characters
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Select Model Tier</CardTitle>
          <CardDescription>Choose your preferred GPT model</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={state.modelTier} onValueChange={(value: any) => setState((prev) => ({ ...prev, modelTier: value }))}>
            {(Object.entries(MODEL_PRICING) as Array<[string, typeof MODEL_PRICING['gpt-5']]>).map(([key, pricing]) => (
              <div key={key} className="flex items-center space-x-3 p-3 border border-slate-200 rounded-lg mb-3 hover:bg-slate-50">
                <RadioGroupItem value={key} id={key} />
                <Label htmlFor={key} className="flex-1 cursor-pointer">
                  <div className="font-semibold text-slate-900">{pricing.name}</div>
                  <div className="text-sm text-slate-600">
                    Input: {pricing.input} / 1K tokens • Output: {pricing.output} / 1K tokens
                  </div>
                </Label>
              </div>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Estimated Monthly Sessions</CardTitle>
          <CardDescription>How many user interactions per month?</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <Slider
                value={[state.monthlySessions]}
                onValueChange={(value) => setState((prev) => ({ ...prev, monthlySessions: value[0] }))}
                min={100}
                max={10000}
                step={100}
                className="w-full"
              />
              <div className="mt-2 text-sm text-slate-600">100 - 10,000 sessions</div>
            </div>
            <Input
              type="number"
              value={state.monthlySessions}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  monthlySessions: Math.min(10000, Math.max(100, parseInt(e.target.value) || 100)),
                }))
              }
              className="w-24"
              min={100}
              max={10000}
            />
          </div>
          <div className="mt-3 text-center font-semibold text-slate-900">
            {state.monthlySessions.toLocaleString()} sessions/month
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={onCalculate}
        disabled={loading || !state.problemStatement.trim()}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 text-base"
      >
        {loading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <CalculatorIcon className="h-5 w-5 mr-2" />}
        {loading ? 'Calculating...' : 'Calculate Credits'}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Examples</CardTitle>
          <CardDescription>Click to auto-fill</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {QUICK_EXAMPLES.map((example, i) => (
            <button
              key={i}
              onClick={() => onLoadExample(example)}
              className="w-full text-left text-sm p-2 rounded hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-colors"
            >
              {example}
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function ResultsPanel({ response, onCopySummary }: { response: AgentResponse; onCopySummary: () => void }) {
  const result = response.result
  const breakdown = result?.cost_breakdown
  const architecture = result?.architecture
  const tokens = result?.token_estimate
  const recommendations = result?.recommendations || []

  if (!breakdown) {
    return (
      <Alert className="bg-blue-50 border-blue-200">
        <AlertCircle className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">{response.message || 'Results pending...'}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-8 border border-blue-200">
        <p className="text-slate-600 mb-1">Total Monthly Cost</p>
        <h2 className="text-5xl font-bold text-slate-900 mb-4">${breakdown.total_monthly?.toFixed(2) || '0.00'}</h2>
        <p className="text-slate-600">
          Per session: ${breakdown.total_monthly && breakdown.total_monthly > 0 ? (breakdown.total_monthly / 1000).toFixed(4) : '0.00'}
        </p>
      </div>

      {architecture && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Recommended Architecture
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600 mb-1">Agent Pattern</p>
                <p className="font-semibold text-slate-900">{architecture.agent_pattern || 'Standard'}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600 mb-1">Number of Agents</p>
                <p className="font-semibold text-slate-900">{architecture.num_agents || 1}</p>
              </div>
              {architecture.components && (
                <>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Knowledge Bases</p>
                    <p className="font-semibold text-slate-900">{architecture.components.knowledge_bases || 0}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Tools Integrated</p>
                    <p className="font-semibold text-slate-900">{architecture.components.tools || 0}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">RAI Checks</p>
                    <p className="font-semibold text-slate-900">{architecture.components.rai_checks || 0}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Memory Sessions</p>
                    <p className="font-semibold text-slate-900">{architecture.components.memory_sessions || 0}</p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Cost Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead className="text-right">Monthly Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.agents !== undefined && (
                <TableRow>
                  <TableCell>Agents</TableCell>
                  <TableCell className="text-right">${breakdown.agents.toFixed(2)}</TableCell>
                </TableRow>
              )}
              {breakdown.knowledge_bases !== undefined && (
                <TableRow>
                  <TableCell>Knowledge Bases</TableCell>
                  <TableCell className="text-right">${breakdown.knowledge_bases.toFixed(2)}</TableCell>
                </TableRow>
              )}
              {breakdown.tools !== undefined && (
                <TableRow>
                  <TableCell>Tools</TableCell>
                  <TableCell className="text-right">${breakdown.tools.toFixed(2)}</TableCell>
                </TableRow>
              )}
              {breakdown.rai !== undefined && (
                <TableRow>
                  <TableCell>RAI (Responsible AI)</TableCell>
                  <TableCell className="text-right">${breakdown.rai.toFixed(2)}</TableCell>
                </TableRow>
              )}
              {breakdown.memory_sessions !== undefined && (
                <TableRow>
                  <TableCell>Memory Sessions</TableCell>
                  <TableCell className="text-right">${breakdown.memory_sessions.toFixed(2)}</TableCell>
                </TableRow>
              )}
              <TableRow className="font-semibold border-t-2 border-slate-300">
                <TableCell>Total</TableCell>
                <TableCell className="text-right">${breakdown.total_monthly?.toFixed(2) || '0.00'}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {tokens && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              Token Estimates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible>
              <AccordionItem value="tokens">
                <AccordionTrigger>View detailed token analysis</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <p className="text-sm text-slate-600 mb-1">Avg Input Tokens/Request</p>
                        <p className="font-semibold text-slate-900">{tokens.avg_input_tokens?.toLocaleString() || '0'}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-lg">
                        <p className="text-sm text-slate-600 mb-1">Avg Output Tokens/Response</p>
                        <p className="font-semibold text-slate-900">{tokens.avg_output_tokens?.toLocaleString() || '0'}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-slate-600 mb-1">Monthly Token Volume</p>
                      <p className="font-semibold text-slate-900">{tokens.monthly_tokens?.toLocaleString() || '0'}</p>
                    </div>
                    {tokens.breakdown && (
                      <div>
                        <p className="font-semibold text-slate-900 mb-3">Token Breakdown</p>
                        <div className="space-y-2">
                          {tokens.breakdown.agent_interaction && (
                            <div className="flex justify-between p-2 bg-slate-50 rounded">
                              <span className="text-slate-600">Agent Interaction</span>
                              <span className="font-semibold">{tokens.breakdown.agent_interaction?.toLocaleString() || '0'}</span>
                            </div>
                          )}
                          {tokens.breakdown.kb_retrieval && (
                            <div className="flex justify-between p-2 bg-slate-50 rounded">
                              <span className="text-slate-600">KB Retrieval</span>
                              <span className="font-semibold">{tokens.breakdown.kb_retrieval?.toLocaleString() || '0'}</span>
                            </div>
                          )}
                          {tokens.breakdown.tool_calls && (
                            <div className="flex justify-between p-2 bg-slate-50 rounded">
                              <span className="text-slate-600">Tool Calls</span>
                              <span className="font-semibold">{tokens.breakdown.tool_calls?.toLocaleString() || '0'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}

      {recommendations.length > 0 && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-900 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex gap-3 text-slate-700">
                  <span className="text-green-600 font-bold mt-1">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Accordion type="single" collapsible>
        <AccordionItem value="details">
          <AccordionTrigger>View all cost details</AccordionTrigger>
          <AccordionContent>
            <div className="pt-4 text-sm text-slate-600 space-y-2">
              <p>
                Your cost estimate is based on the recommended architecture and your specified monthly session volume. Costs may vary
                based on actual token usage and specific tool integrations.
              </p>
              <Separator className="my-4" />
              <div className="grid grid-cols-2 gap-4 text-slate-900">
                <div>
                  <p className="font-semibold mb-2">Cost Factors</p>
                  <ul className="space-y-1">
                    <li>- Model tier pricing</li>
                    <li>- Agent complexity</li>
                    <li>- Knowledge base size</li>
                    <li>- Tool integration count</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold mb-2">Included in Estimate</p>
                  <ul className="space-y-1">
                    <li>- Monthly agent usage</li>
                    <li>- Token processing</li>
                    <li>- RAI monitoring</li>
                    <li>- Memory session storage</li>
                  </ul>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className="grid grid-cols-3 gap-3 pt-4">
        <Button variant="outline" onClick={onCopySummary} className="gap-2">
          <Copy className="h-4 w-4" />
          Copy Summary
        </Button>
        <Button variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
        <Button variant="secondary" className="gap-2">
          <CalculatorIcon className="h-4 w-4" />
          Recalculate
        </Button>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <Card className="border-2 border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />
            <h3 className="text-lg font-semibold text-slate-900">Calculating your credits...</h3>
            <p className="text-slate-600 text-center max-w-sm">
              Our agents are analyzing your architecture and estimating costs. This typically takes a few seconds.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-gradient-to-r from-slate-200 to-slate-100 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function EmptyState() {
  return (
    <Card className="border-2 border-dashed border-slate-300">
      <CardContent className="pt-12">
        <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
            <CalculatorIcon className="h-8 w-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No calculation yet</h3>
          <p className="text-slate-600 max-w-sm">
            Describe your use case, select your model tier, and set your monthly session count to calculate your credit costs.
          </p>
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200 text-sm text-slate-700">
            <p className="font-semibold mb-2">Example Use Case:</p>
            <p>A customer support chatbot that handles 5,000 monthly sessions with access to your knowledge base and integration with email systems.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
