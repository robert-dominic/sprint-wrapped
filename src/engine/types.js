/**
 * Engine data contract (JSDoc only). Spec 03 builds EngineInput from Jira; buildStory returns Story.
 * All input times are ISO strings. Status and sprint ids may be numbers or strings; they are
 * compared as strings.
 */

/** @typedef {'todo' | 'inprogress' | 'done'} Category */

/**
 * @typedef {Object} SprintInput
 * @property {number | string} id
 * @property {string} name
 * @property {string} goal raw goal text, or '' (one goal per line)
 * @property {string} start
 * @property {string} completed actual completion time
 * @property {string | null} plannedEnd
 * @property {{ id: number | string, name: string } | null} nextSprint
 */

/**
 * @typedef {Object} Column a board column, left → right
 * @property {string} name
 * @property {Array<number | string>} statusIds
 * @property {Category} category
 */

/**
 * @typedef {Object} Person
 * @property {string} name
 * @property {string | null} avatarUrl
 * @property {boolean} isApp app or bot account (excluded from people involved)
 */

/**
 * @typedef {Object} IssueInput every item that was in the sprint at any moment of its window
 * @property {string} key
 * @property {string} summary
 * @property {string} type issue type name
 * @property {boolean} isBug
 * @property {boolean} isSubtask sub-tasks are skipped everywhere
 * @property {number | null} points
 * @property {string | null} assigneeId assignee at completion
 * @property {string | null} creatorId
 * @property {string} created
 * @property {string | number} initialStatus status id at creation
 * @property {Array<{ at: string, from: string | number, to: string | number, by: string | null }>} statusHistory sorted
 * @property {Array<{ at: string, sprintIdsBefore: Array<number | string>, sprintIdsAfter: Array<number | string>, by: string | null }>} sprintHistory sorted
 * @property {Array<{ at: string, from: string | null, to: string | null, by: string | null }>} assigneeHistory sorted
 * @property {Array<{ at: string, by: string | null }>} comments
 */

/**
 * @typedef {Object} BugReported a project Bug created inside the sprint window
 * @property {string} key
 * @property {string} summary
 * @property {string} created
 * @property {string | null} doneAt when it reached a Done-category status, if ever
 * @property {string | null} priority Jira priority name
 * @property {string | null} assigneeId
 */

/**
 * @typedef {Object} PastSprint a closed sprint of the same board, newest first
 * @property {number | string} id
 * @property {string} name
 * @property {string} start
 * @property {string} completed
 * @property {number} finished finished items
 * @property {number | null} finishedPoints
 * @property {number | null} bugFixShare 0..1
 */

/**
 * @typedef {Object} EngineInput
 * @property {SprintInput} sprint
 * @property {Column[]} columns
 * @property {Object<string, { name: string, category: Category }>} statuses by status id
 * @property {boolean} hasBugType
 * @property {Object<string, Person>} people by account id
 * @property {IssueInput[]} issues
 * @property {BugReported[]} bugsReported
 * @property {PastSprint[]} pastSprints
 */

/** @typedef {'points' | 'items'} Unit */

/** @typedef {{ id: string, name: string, avatarUrl: string | null }} PersonOut */

/** @typedef {{ value: number, unit: 'days' | 'hours' | 'minutes' }} LengthLabel */

/**
 * @typedef {Object} OverviewSlide
 * @property {'overview'} id
 * @property {string} name
 * @property {string} range e.g. "Nov 23 – Dec 6"
 * @property {LengthLabel} length
 * @property {number} itemCount items in the sprint at completion
 * @property {string[]} goals
 * @property {PersonOut[]} people
 */

/**
 * @typedef {Object} DeliverySlide
 * @property {'delivery'} id
 * @property {Unit} unit
 * @property {number} pct whole number
 * @property {number} finishedSize
 * @property {number} unfinishedSize
 * @property {number} totalSize
 * @property {number} finishedItems
 * @property {number} totalItems
 * @property {string} verdict
 * @property {boolean} celebrate
 * @property {string[]} goals
 */

/**
 * @typedef {{ kind: 'next', sprintId: number | string, sprintName: string | null } | { kind: 'backlog' }} WentTo
 */

/**
 * @typedef {Object} ScopeSlide
 * @property {'scope'} id
 * @property {number} plannedAtStart
 * @property {number} atEnd
 * @property {number | null} netPct null when nothing was planned at start
 * @property {Array<{ key: string, summary: string, by: string | null, at: string, day: string }>} added
 * @property {Array<{ key: string, summary: string, by: string | null, at: string, day: string, went: WentTo }>} removed
 */

/**
 * @typedef {'waiting' | 'working' | 'review'} TimeGroup
 */

/**
 * @typedef {Object} TimeSlide
 * @property {'time'} id
 * @property {number} totalMs
 * @property {Array<{ id: TimeGroup, label: string, ms: number, pct: number }>} groups
 * @property {Array<{ name: string, group: TimeGroup, ms: number, pct: number }>} columns
 * @property {{ id: TimeGroup, label: string, pct: number }} headline the largest group
 * @property {string} sentence
 */

/**
 * @typedef {Object} Bottleneck
 * @property {string} key
 * @property {string} summary
 * @property {string | null} assigneeId
 * @property {string} column
 * @property {number} timeMs
 * @property {number} usualMs
 * @property {string} label e.g. "6 days"
 * @property {string} usualLabel
 * @property {boolean} finished Done at completion
 * @property {boolean} alsoUnfinished in the sprint at completion and not Done
 */

/**
 * @typedef {Object} BottlenecksSlide
 * @property {'bottlenecks'} id
 * @property {Bottleneck[]} all ranked by excess over the usual
 * @property {Bottleneck[]} top first 2
 * @property {number} more how many are behind "+ more"
 */

/** @typedef {'finishedSize' | 'reviews' | 'bugsFixed' | 'comments' | 'organizing'} Metric */
/** @typedef {'finisher' | 'unblocker' | 'bugSquasher' | 'organizer'} AwardId */

/**
 * @typedef {Object} TeamSlide
 * @property {'team'} id
 * @property {Unit} unit
 * @property {Array<PersonOut & { metrics: Record<Metric, number>, standout: { metric: Metric, value: number } | null, awards: AwardId[] }>} people
 * @property {Array<{ id: AwardId, label: string, personId: string, value: number }>} awards
 */

/**
 * @typedef {Object} UnfinishedSlide
 * @property {'unfinished'} id
 * @property {Unit} unit
 * @property {Array<{ key: string, summary: string, assigneeId: string | null, size: number, stoppedIn: string, went: WentTo, alsoBottleneck: boolean, addedMidSprint: boolean }>} items
 * @property {number} totalSize
 * @property {number} toNext
 * @property {number} toBacklog
 * @property {string | null} nextSprintName
 * @property {{ kind: 'added' | 'neverStarted', count: number, total: number, text: string } | null} insight
 */

/**
 * @typedef {Object} VelocitySlide
 * @property {'velocity'} id
 * @property {Unit} unit
 * @property {Array<{ name: string, value: number, current: boolean }>} series oldest → newest, this sprint last
 * @property {number} usual median of the past sprints shown
 * @property {boolean} record
 * @property {{ from: number, to: number, text: string }} tip
 */

/**
 * @typedef {Object} QualitySlide
 * @property {'quality'} id
 * @property {true} [zero] no bugs reported (only id and zero are set)
 * @property {number} [reported]
 * @property {number} [fixed]
 * @property {number} [open]
 * @property {number | null} [typicalFixMs]
 * @property {string | null} [typicalFixLabel]
 * @property {number | null} [bugFixPct] whole number
 * @property {number | null} [previousPct]
 * @property {Array<{ key: string, summary: string, priority: string | null, assigneeId: string | null, created: string }>} [openList]
 */

/**
 * @typedef {Object} SummarySlide
 * @property {'summary'} id
 * @property {{ kind: string, text: string }} win
 * @property {{ kind: string, text: string } | null} problem
 * @property {{ kind: string, text: string }} nextStep
 */

/**
 * @typedef {OverviewSlide | DeliverySlide | ScopeSlide | TimeSlide | BottlenecksSlide | TeamSlide
 *   | UnfinishedSlide | VelocitySlide | QualitySlide | SummarySlide} Slide
 */

/**
 * @typedef {Object} Story
 * @property {{ id: number | string, name: string, start: string, end: string, days: number,
 *   length: LengthLabel, range: string, unit: Unit, people: PersonOut[] }} sprint
 * @property {Slide[]} slides null slides already removed, order kept
 */

export {};
