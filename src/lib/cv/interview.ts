import type { CvDocument } from "./model";
import { matchJob, type JobDescription } from "./job-match";

export type InterviewQuestionGroup =
  | "Motivation and fit"
  | "Evidence from your CV"
  | "Requirements from the job description"
  | "Questions to ask the employer";

export type InterviewQuestion = {
  group: InterviewQuestionGroup;
  prompt: string;
};

export type InterviewPrep = {
  questions: InterviewQuestion[];
  disclaimer: string;
};

function trimLine(value: string, max = 180): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/**
 * Builds practice interview prompts from the user's own CV and the supplied job
 * description. Everything is derived from their text — no question claims to
 * be what an employer will ask.
 */
export function buildInterviewPrep(cv: CvDocument, job: JobDescription): InterviewPrep {
  const match = matchJob(cv, job);
  const title = job.title?.trim() || "this role";
  const company = job.company?.trim();
  const questions: InterviewQuestion[] = [];

  questions.push({
    group: "Motivation and fit",
    prompt: `Why are you interested in ${title}${company ? ` at ${company}` : ""}? Prepare a reason tied to the work itself, not only the company name.`,
  });
  if (cv.contact.title?.trim()) {
    questions.push({
      group: "Motivation and fit",
      prompt: `Your CV describes you as ${cv.contact.title.trim()}. Which two experiences best support that for this role?`,
    });
  }
  questions.push({
    group: "Motivation and fit",
    prompt:
      "Which of your achievements best shows you can do the core of this job? Be ready to explain what you did and what changed as a result.",
  });

  let evidenceCount = 0;
  for (const item of cv.experience) {
    if (evidenceCount >= 4) break;
    const label = [item.role, item.company].filter(Boolean).join(" at ") || "your most recent role";
    const bullet = item.bullets.find((value) => value.trim().length >= 24);
    if (bullet) {
      questions.push({
        group: "Evidence from your CV",
        prompt: `Be ready to expand on this bullet from your time as ${label}: “${trimLine(bullet)}” — what was the situation, what did you do, and what was the result?`,
      });
    } else {
      questions.push({
        group: "Evidence from your CV",
        prompt: `Walk through your work as ${label}: the scope you owned, the decisions you made and the results you can evidence.`,
      });
    }
    evidenceCount += 1;
  }

  const matchedRequirements = match.requirements.filter((requirement) => requirement.matched).slice(0, 4);
  for (const requirement of matchedRequirements) {
    questions.push({
      group: "Requirements from the job description",
      prompt: `Prepare a concrete example that covers this requirement: “${trimLine(requirement.text)}”.`,
    });
  }

  const unmatchedRequirements = match.requirements.filter((requirement) => !requirement.matched).slice(0, 4);
  for (const requirement of unmatchedRequirements) {
    questions.push({
      group: "Requirements from the job description",
      prompt: `This line from the description is not clearly evidenced in your CV: “${trimLine(requirement.text)}”. Decide whether you have a truthful example — if not, be ready to say so plainly.`,
    });
  }

  if (matchedRequirements.length === 0 && unmatchedRequirements.length === 0) {
    const missing = match.missingKeywords.slice(0, 5);
    for (const keyword of missing) {
      questions.push({
        group: "Requirements from the job description",
        prompt: `The term “${keyword}” does not appear in your CV. Only prepare an example if it is genuinely part of your experience.`,
      });
    }
  }

  questions.push({
    group: "Questions to ask the employer",
    prompt: `What would success look like in the first six months of ${title}?`,
  });
  questions.push({
    group: "Questions to ask the employer",
    prompt: "How is the team structured, and who would I work with most closely?",
  });
  questions.push({
    group: "Questions to ask the employer",
    prompt: "What are the most important problems this role is expected to solve this year?",
  });
  questions.push({
    group: "Questions to ask the employer",
    prompt: company ? `How does ${company} measure progress in this team?` : "How does the team measure progress?",
  });

  return {
    questions,
    disclaimer:
      "These are practice prompts generated from your CV and this job description. They are not the questions the employer will ask, and no tool can predict an interview.",
  };
}
