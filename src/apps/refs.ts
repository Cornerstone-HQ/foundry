import type { CollectionName } from '../data/types'

/**
 * Every relationship added by applications. On delete, "cascade" removes the referring record;
 * otherwise the reference is cleared. The same list unlinks records that end up in another venture.
 */
export const REFS: [from: CollectionName, field: string, to: CollectionName, cascade?: boolean][] = [
  ['assets', 'projectIds', 'projects'], ['assets', 'productIds', 'product'], ['assets', 'campaignIds', 'campaigns'], ['assets', 'docIds', 'docs'],
  ['licenses', 'assetIds', 'assets'], ['licenses', 'docIds', 'docs'], ['licenses', 'financeId', 'finance'],
  ['permissions', 'assetIds', 'assets'], ['permissions', 'projectIds', 'projects'], ['permissions', 'docIds', 'docs'],
  ['clearances', 'targetId', 'projects'], ['clearances', 'targetId', 'product'], ['clearances', 'targetId', 'campaigns'],
  ['clearanceItems', 'clearanceId', 'clearances', true], ['clearanceItems', 'assetId', 'assets'],
  ['estimates', 'clientId', 'clients'], ['estimates', 'projectId', 'projects'],
  ['estimateLines', 'estimateId', 'estimates', true], ['estimateLines', 'serviceId', 'services'],
  ['engagements', 'clientId', 'clients'], ['engagements', 'projectId', 'projects'], ['engagements', 'estimateId', 'estimates'],
  ['engagements', 'docIds', 'docs'],
  ['changeOrders', 'engagementId', 'engagements', true],
  ['timeEntries', 'engagementId', 'engagements', true], ['timeEntries', 'taskId', 'tasks'],
  ['costs', 'engagementId', 'engagements', true], ['costs', 'financeId', 'finance'],
  ['payments', 'engagementId', 'engagements', true], ['payments', 'financeId', 'finance'],
]
