// Code node "Read assessments". Input: one Messages API response per ticket,
// in the same order as "Build Claude requests". Output: { number, assessment }
// ready for PUT /integrations/tickets/:number/assessment. A response that
// can't be used becomes needs_info, so a person looks at it instead of the
// workflow retrying (and paying) forever.
const requests = $('Build Claude requests').all();

const manualLook = (why) => ({
  verdict: 'needs_info',
  summary: `Automatic triage couldn't assess this (${why}). Needs a manual look.`,
  confidence: 'low',
});

const parse = (res) => {
  if (res.stop_reason === 'refusal') return manualLook('the model declined');
  if (res.stop_reason === 'max_tokens') return manualLook('the reply was cut off');
  const text = (res.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    const a = JSON.parse(text);
    if (!['valid', 'invalid', 'needs_info'].includes(a.verdict) || !a.summary) return manualLook('the reply was incomplete');
    return {
      verdict: a.verdict,
      summary: String(a.summary).slice(0, 1000),
      reasoning: String(a.reasoning ?? '').slice(0, 5000),
      suspectedArea: String(a.suspectedArea ?? '').slice(0, 300),
      confidence: ['low', 'medium', 'high'].includes(a.confidence) ? a.confidence : 'low',
    };
  } catch {
    return manualLook('the reply was not valid JSON');
  }
};

return $input.all().map((item, i) => ({
  json: {
    number: requests[i].json.number,
    assessment: { ...parse(item.json), assessedBy: 'claude-api', model: item.json.model ?? null },
  },
}));
