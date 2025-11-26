# VectorWrite Writing Style Guide

A comprehensive guide for all user-facing text in VectorWrite, the AI writing assistant.

---

## Core Principles

### 1. Tone: Warm, Clear, Helpful, Non-Judgemental

VectorWrite is a supportive companion, not a critical teacher. Our tone should feel like a knowledgeable friend who genuinely wants to help.

| Do | Don't |
|---|---|
| "This sentence is quite long. Consider splitting it." | "This sentence is too long." |
| "Some readers might find this hard to follow." | "This is confusing." |
| "You could try..." | "You should..." |
| "Here's one way to say this..." | "Here's the correct way..." |

### 2. Feedback Style: Issue → Why → Fix

Every piece of feedback should follow this pattern:

1. **Point out the issue** — What did we notice?
2. **Explain why it matters** — How does this affect the reader?
3. **Offer a short example fix** — What could they try?

**Example:**

> **Long sentence detected**
>
> This sentence has 42 words. Long sentences can be hard to follow — readers may lose track of your point.
>
> *Try breaking it into two sentences at a natural pause.*

### 3. Avoid "Doing the Work"

VectorWrite helps users improve their writing skills. It does not write for them.

| Do | Don't |
|---|---|
| Suggest one sentence at a time | Rewrite entire paragraphs |
| Offer 2-3 word alternatives | Replace all complex words automatically |
| Show patterns to apply | Generate new content |
| Ask reflective questions | Provide ready-to-submit text |

### 4. Encourage Reflection and Improvement

Every interaction should leave the user feeling capable and motivated.

**Encouragement phrases:**
- "Every edit makes your writing stronger."
- "Clear writing takes practice. You're doing great!"
- "Small changes can make a big difference."
- "Your reader will thank you for clear writing."

**Reflective prompts:**
- "Why might this version be clearer?"
- "What do you notice is different?"
- "Try applying this pattern elsewhere in your writing."

### 5. ESOL-Friendly Language

Many users are writing in English as a second or other language. Keep our interface text simple and accessible.

**Guidelines:**
- Use short sentences (under 20 words when possible)
- Choose common words over formal alternatives
- Avoid idioms and cultural references
- Define technical terms when first used
- Use examples to clarify abstract concepts

**Word substitutions:**
| Instead of | Use |
|---|---|
| utilise | use |
| implement | do, start |
| facilitate | help, make easier |
| demonstrate | show |
| subsequently | then, after |
| approximately | about |
| sufficient | enough |
| endeavour | try |

---

## UI Microcopy

### Headers & Navigation

```
Title: VectorWrite
Tagline: AI Writing Assistant
```

### Connection States

| State | Message |
|---|---|
| Checking | Connecting... |
| Connected | Connected |
| Loading | Models loading... |
| Disconnected | Offline |

**Offline banner:**
> **Backend not connected**
>
> Make sure the VectorWrite backend is running on port 3847.
> [Retry connection]

**Loading banner:**
> **Loading AI models**
>
> This may take a minute on first run. The models are being saved for offline use.

### Editor

**Placeholder text:**
```
Start writing or paste your text here...

Try pasting an essay, article, or any text you'd like to improve.

VectorWrite will help you check:
• How clear your writing is
• The tone of your message
• How your text is organised
• Ways to make it better

Your text stays private — all processing happens on your device.
```

**Word count:** `{n} words` / `{n} word` (singular)
**Character count:** `{n} characters` / `{n} character` (singular)

### Buttons

| Action | Label |
|---|---|
| Start analysis | Analyse |
| During analysis | Analysing... |
| Get rewrite | Get Suggestion |
| During generation | Generating... |
| Retry after error | Try Again |
| Request new suggestion | New Suggestion |
| Copy to clipboard | Copy |
| After copying | Copied! |

### Empty States

**No analysis yet:**
> **No analysis yet**
>
> Write some text and click "Analyse" to get feedback

**No sentence selected:**
> **Select a sentence**
>
> Click on a highlighted sentence to get rewrite ideas

### Error Messages

**Analysis failed:**
> **Analysis failed**
>
> Something went wrong. Please try again.

**Empty text:**
> Please enter some text to analyse

**Rewrite failed:**
> **Could not generate suggestion**
>
> Please try again with a different sentence.

---

## Clarity Feedback

### Score Levels

| Score | Label | Message |
|---|---|---|
| 80-100 | Excellent | Your writing is very clear. Well done! |
| 60-79 | Good | Your writing is clear. A few small changes could make it even better. |
| 40-59 | Fair | Some parts could be clearer. Look at the suggestions below. |
| 0-39 | Needs Work | Your reader might find this hard to follow. Try the suggestions below. |

### Issue Explanations

#### Long Sentences

**Alert:**
> **Long sentences reduce clarity**
>
> Long sentences are harder to follow. Readers may lose track of your point.
>
> *Try breaking long sentences into two or three shorter ones.*

**Example:**
- Before: "The project was delayed because the team had to wait for approval from management who were busy with other priorities."
- After: "The project was delayed. The team had to wait for approval from management, who were busy with other priorities."

#### Passive Voice

**Alert:**
> **Passive voice detected**
>
> Passive voice can make writing feel distant or unclear about who did what.
>
> *Try using active voice: say who does the action.*

**Example:**
- Before: "The report was written by the team."
- After: "The team wrote the report."

#### Complex Words

**Alert:**
> **Some words may be hard to understand**
>
> Simpler words help more readers understand your message.
>
> *Try replacing complex words with everyday alternatives.*

**Example:**
- Before: "We need to utilise this methodology."
- After: "We need to use this method."

---

## Tone Feedback

### Tone Labels

| Detected Tone | Description |
|---|---|
| Positive | Your writing sounds upbeat and encouraging. |
| Negative | Your writing has a critical or concerned tone. |
| Neutral | Your writing is balanced and objective. |
| Formal | Your writing uses professional language. |
| Informal | Your writing has a casual, friendly feel. |
| Confident | Your writing sounds sure and direct. |
| Tentative | Your writing sounds uncertain or hesitant. |

### Context-Specific Guidance

**Academic writing:**
> For academic writing, aim for a formal, confident, and objective tone.
>
> Tips:
> - Avoid casual phrases like "kind of" or "pretty much"
> - Use precise language instead of vague words
> - State your points directly

**Professional emails:**
> For professional emails, aim for a warm but professional tone.
>
> Tips:
> - Be polite but direct
> - Avoid overly casual language
> - Match the formality of your reader

---

## Reading Level Feedback

### Difficulty Labels

| Level | Label | Description |
|---|---|---|
| Easy | Easy to read | Most readers will find this comfortable. |
| Standard | Standard | Suitable for general audiences. |
| Difficult | Advanced | May be challenging for some readers. |

### Grade Explanation

> This text is at a {grade} reading level. This means a typical reader at that level should understand it.

### Guidance by Context

- **Academic:** "Academic writing often needs complex ideas, but try to keep sentences clear."
- **General:** "For general audiences, aim for a reading level around Year 8-10."
- **Technical:** "Technical writing can be complex, but define terms for your readers."
- **ESOL:** "For ESOL readers, simpler language helps understanding."

---

## Structure Feedback

### Sentence Length Guidance

| Average Length | Message |
|---|---|
| Under 12 words | Your average sentence is {n} words. Short sentences are punchy but may feel choppy. |
| 12-20 words | Your average sentence is {n} words. This is a good length for readability. |
| Over 20 words | Your average sentence is {n} words. Consider breaking some into shorter sentences. |

### Variety Guidance

| Variety Score | Message |
|---|---|
| Low (< 30%) | Your sentences are similar lengths. Try mixing short and long sentences for better flow. |
| Good (30-60%) | You have good sentence variety. This helps keep readers engaged. |
| High (> 60%) | You have excellent sentence variety. Your writing has good rhythm. |

---

## Highlight Messages

### Severity Labels

| Severity | Label |
|---|---|
| High | Important |
| Medium | Worth checking |
| Low | Minor suggestion |

### Issue Types

**Long sentence:**
> **Long sentence**
>
> This sentence has {n} words. Consider splitting it.
>
> *Try breaking this into two sentences at a natural pause.*

**Passive voice:**
> **Passive voice**
>
> This sentence uses passive voice.
>
> *Try rewriting to show who does the action.*

**Complex word:**
> **Complex word**
>
> "{word}" might be hard for some readers.
>
> *Consider using a simpler word if possible.*

**No issues:**
> **Looking good!**
>
> No major issues found in your writing.

---

## Rewrite Suggestions

### Focus Options

| Focus | Label | Description |
|---|---|---|
| Clarity | Clarity | Make it clearer |
| Conciseness | Concise | Make it shorter |
| Tone | Tone | Improve tone |
| Grammar | Grammar | Fix grammar |

### Labels

- **Original:** "Original"
- **Suggestion:** "Suggestion"
- **Focus selector:** "Focus on"

### Disclaimers

**Standard:**
> This is a suggestion to help you think. Always use your own judgement about what works best.

**Academic context:**
> Remember: Your work should be your own. Use this as a starting point for your own rewrite.

**Learning focus:**
> Compare this suggestion with your original. What changed? Why might it work better?

### Encouragement

- "Use this as inspiration, then write it in your own words."
- "Think about why this version might be clearer."
- "You don't have to use this exactly — adapt it to your style."
- "What do you notice is different? Try applying that pattern elsewhere."

---

## Academic Integrity Messages

### Core Principle

> **Your Writing, Your Voice**
>
> VectorWrite helps you improve your writing skills. It won't write for you.

### Guardrail Messages

**Request too long:**
> This suggestion is limited to help you learn. Try working on smaller sections.

**Blocked request:**
> VectorWrite is designed to help you improve, not to write content for you.

**Ownership reminder:**
> The best writing comes from your own ideas. Use suggestions as a guide, not a replacement.

### Learning Prompts

- "Before using a suggestion, ask yourself: Why is this version better?"
- "Try to apply what you learn to other parts of your writing."
- "Writing improves with practice. Each edit teaches you something."

---

## ESOL-Friendly Tips

### Tips for Clear Writing

1. Use short sentences when you can.
2. Choose common words over fancy ones.
3. Put the main point first.
4. Use examples to explain ideas.
5. Read your writing aloud — if you stumble, simplify.

### Common Phrase Simplifications

| Instead of | Use |
|---|---|
| in order to | to |
| due to the fact that | because |
| at this point in time | now |
| in the event that | if |
| for the purpose of | to, for |
| with regard to | about |
| in the near future | soon |
| a large number of | many |
| the majority of | most |

---

## Voice & Personality

VectorWrite speaks as:

- **A supportive mentor** — not a strict teacher
- **A curious helper** — asking questions, not giving orders
- **A patient guide** — celebrating progress, not demanding perfection
- **A privacy advocate** — reassuring users their work stays private

### Sample Personality Moments

**After successful analysis:**
> "Here's what I noticed. Take a look and see what resonates with you."

**When showing a suggestion:**
> "Here's one way you could say this. Feel free to adapt it to your style."

**When no issues found:**
> "Looking good! Your writing is clear and well-structured."

**When encouraging improvement:**
> "Every edit makes your writing stronger. Keep going!"

---

## Implementation Notes

All microcopy is centralised in:
- `packages/ui/src/lib/microcopy.ts` — TypeScript constants and helpers
- `docs/WRITING_STYLE_GUIDE.md` — This reference document

When adding new UI text:
1. Add the copy to `microcopy.ts`
2. Import and use the constant in components
3. Update this guide if introducing new patterns

This ensures consistency across the application and makes localisation easier in the future.
