export interface Department { id: string; name: string; planned?: string }

/** `planned` names the dedicated records not built yet. Tasks and documents work in every department. */
export const DEPARTMENTS: Department[] = [
  { id: 'strategy', name: 'Executive & Strategy' },
  { id: 'product', name: 'Product & Development' },
  { id: 'research', name: 'Research & Intelligence' },
  { id: 'marketing', name: 'Marketing & Growth', planned: 'Brand assets, content calendar, campaign planning, channels and experiments' },
  { id: 'sales', name: 'Sales & Customers', planned: 'Customer profiles, leads, pipeline, segments and support' },
  { id: 'finance', name: 'Finance' },
  { id: 'operations', name: 'Operations', planned: 'Procedures, recurring workflows, vendors, checklists and incidents' },
  { id: 'legal', name: 'Legal & Compliance', planned: 'Entity details, contracts, licences, IP and renewal reminders' },
  { id: 'people', name: 'People & Organization', planned: 'Team directory, roles, org chart, onboarding and hiring plans' },
  { id: 'exit', name: 'Exit Readiness' },
]

export interface Blueprint {
  id: string
  name: string
  summary: string
  departments: string[]
  folders: string[]
  templates: { title: string; body: string }[]
}

const meeting = { title: 'Meeting notes template', body: 'Date:\nAttendees:\n\nDiscussion\n\nDecisions\n\nActions' }
const sop = { title: 'Standard operating procedure template', body: 'Purpose:\nOwner:\nWhen it runs:\n\nSteps\n1.\n\nIf something goes wrong' }

export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'general',
    name: 'General business',
    summary: 'Every department, with policy, playbook and meeting folders.',
    departments: ['strategy', 'research', 'marketing', 'sales', 'finance', 'operations', 'legal', 'people', 'exit'],
    folders: ['Policies', 'Playbooks', 'Meeting notes'],
    templates: [meeting, sop],
  },
  {
    id: 'software',
    name: 'Software / digital product',
    summary: 'Adds product development, with product and experiment templates.',
    departments: DEPARTMENTS.map((d) => d.id),
    folders: ['Product docs', 'Research', 'Meeting notes'],
    templates: [
      meeting,
      { title: 'Product requirements template', body: 'Problem:\nWho has it:\nProposed solution:\nOut of scope:\nHow we will know it worked:' },
      { title: 'Validation experiment template', body: 'Hypothesis:\nTest:\nSuccess measure:\nResult:\nWhat we do next:' },
      { title: 'Release checklist template', body: 'Tests pass\nBackup taken\nRelease notes written\nRollback plan agreed' },
    ],
  },
]

export const EXIT_CHECKLIST: [string, string][] = [
  ['processes', 'Core processes are documented'],
  ['finances', 'Financial records are organized'],
  ['ip', 'Intellectual property and assets are recorded'],
  ['relationships', 'Vendor and customer relationships are documented'],
  ['ownership', 'Ownership documentation is complete'],
  ['dependencies', 'Dependencies on the founder are identified'],
  ['access', 'Accounts and access are inventoried (without passwords)'],
  ['knowledge', 'Business knowledge can be handed to a successor'],
  ['risks', 'Outstanding organizational risks are listed'],
]
