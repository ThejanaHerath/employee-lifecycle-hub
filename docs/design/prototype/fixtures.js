const DATA = (() => {
  const TYPES = {
    HIRED: "employee.hired",
    ROLE: "employee.role_changed",
    MANAGER: "employee.manager_changed",
    TEAM: "employee.team_moved",
    LEAVE: "employee.leave_started",
    EXITED: "employee.exited",
    OBSERVATION: "platform.inbound_observation",
  };
  const { HIRED, ROLE, MANAGER, TEAM, LEAVE, EXITED } = TYPES;
  const uuid = (number) => `80dca100-05be-4672-83be-${String(number).padStart(12, "0")}`;
  const at = (day, time) => `2026-12-${String(day).padStart(2, "0")}T${time}:00Z`;
  const minutesAfter = (time, minutes) => new Date(Date.parse(time) + minutes * 60_000).toISOString();
  const isPending = (status) => ["PENDING", "PROCESSING", "PAUSED", "RETRY_SCHEDULED"].includes(status);
  const today = "2026-12-09";
  const asOf = at(9, "10:45");
  const actor = { id: uuid(901), label: "Nadeesha Perera" };
  const manager = { id: uuid(902), label: "Roshan Jayawardena" };
  const pilot = uuid(1);

  const subscriptions = [HIRED, ROLE, TEAM, EXITED];
  const connectors = [
    { id: "github_org", label: "GitHub Organization", display_name: "GitHub Organization (Real)", icon: "git-branch",
      kind: "REAL", status: "ENABLED", subscribed_events: subscriptions, description: "Organization invitations and team membership." },
    { id: "mock_workspace", label: "Mock Workspace", display_name: "Mock Workspace (Email & Channels)", icon: "messages-square",
      kind: "MOCK", status: "ENABLED", subscribed_events: subscriptions, description: "Workspace accounts, email and channel access." },
    { id: "jira_cloud", label: "Jira Cloud Groups", display_name: "Jira Cloud Groups (Real)", icon: "layers-3",
      kind: "REAL", status: "DISABLED", subscribed_events: subscriptions, description: "Jira user groups for managed access." },
    { id: "mock_payroll", label: "Mock Payroll", display_name: "Mock Payroll Sandbox", icon: "wallet",
      kind: "MOCK", status: "DISABLED", subscribed_events: [HIRED, EXITED], description: "Synthetic employee profile sync on hire and exit." },
  ];
  const roles = {
    IT_ADMIN: { label: "IT Admin", name: "Kavindu Silva", initials: "KS", pages: ["dashboard", "events", "timeline", "rules", "integrations", "audit"] },
    HR: { label: "HR Manager", name: actor.label, initials: "NP", pages: ["dashboard", "timeline"] },
    MANAGER: { label: "Team Lead", name: manager.label, initials: "RJ", pages: ["dashboard", "timeline"] },
    PAYROLL_ADMIN: { label: "Payroll Admin", name: "Chaminda Rajapakse", initials: "CR", pages: ["dashboard", "integrations"] },
    AUDITOR: { label: "Auditor", name: "Dilani Fernando", initials: "DF", pages: ["dashboard", "timeline", "audit"] },
  };
  const subjectValues = ["Software Engineer", "QA Engineer", "Product Manager"];
  const grantSlugs = ["engineering", "qa", "product"];
  const rules = subjectValues.flatMap((job, index) => [
    { id: uuid(701 + index * 2), subject_type: "ROLE", subject_value: job, connector_id: "github_org", target_grant: grantSlugs[index], is_active: true },
    { id: uuid(702 + index * 2), subject_type: "ROLE", subject_value: job, connector_id: "mock_workspace", target_grant: `workspace:${grantSlugs[index]}`, is_active: true },
  ]);

  // Amaya matches the repository's HIRE fixture. Other names and dates are synthetic.
  const hires = [
    ["Amaya Bandara", 8, "09:30", 0],
    ["Nuwan Wickramasinghe", 3, "08:10", 2], ["Maya Rodrigo", 3, "10:30", 1],
    ["Tariq Ameer", 4, "08:15", 0], ["Yasara de Mel", 4, "09:00", 1],
    ["Ruvini Senanayake", 4, "09:34", 2], ["Ishan Jayasinghe", 4, "10:25", 0],
    ["Samadhi Fernando", 5, "08:18", 1], ["Harith Silva", 5, "09:41", 0], ["Anuki Perera", 5, "11:52", 2],
    ["Dinuka Ranaweera", 6, "08:16", 1], ["Kasun Mendis", 6, "09:14", 0], ["Rashmi de Zoysa", 6, "10:08", 1],
    ["Nilakshi Gomes", 6, "11:13", 2], ["Ravin Dias", 6, "12:31", 0], ["Shenali Pintos", 6, "14:26", 2],
    ["Amani Raj", 7, "08:56", 2], ["Shanaka Abeywickrama", 7, "09:43", 0], ["Piumi Dissanayake", 7, "10:19", 1],
    ["Malith Gamage", 8, "08:20", 0], ["Anjali Wijesinghe", 8, "08:44", 2],
    ["Vihanga Herath", 8, "10:25", 0], ["Hiruni Peiris", 8, "12:11", 1],
    ["Nimesh de Silva", 9, "08:52", 2], ["Rashan Mathara", 9, "10:12", 1], ["Keshani Jayasuriya", 9, "10:42", 0],
    ["Tharindu Karunaratne", 9, "10:46", 0],
  ];
  const teams = ["Engineering", "Quality Assurance", "Product"];
  const employees = hires.map(([name, day, time, roleIndex], i) => {
    const slug = i === 0 ? "amaya" : name.toLowerCase().split(" ").join(".");
    return {
      id: uuid(i + 1), employee_code: `EMP-${1001 + i}`, full_name: name,
      work_email: `${slug}@surge-demo.test`, github_username: i === 0 ? "amaya-test-dev" : `${slug.replaceAll(".", "-")}-demo`,
      department_team: teams[roleIndex], job_role: subjectValues[roleIndex],
      manager_id: roleIndex === 0 ? manager.id : null, start_date: at(day, time).slice(0, 10),
      hired_at: at(day, time),
    };
  });
  const stagedEmployee = employees.at(-1);

  function snapshot(employee, update = {}) {
    return {
      employment_status: "ACTIVE",
      job_role: employee.job_role,
      department_team: employee.department_team,
      ...update,
    };
  }

  function makeEvent(employee, event_type, occurred_at, sequence_version, previous, current, number) {
    const id = uuid(101 + number);
    return {
      event_id: id, event_type, schema_version: "1.0", sequence_version, occurred_at,
      employee_id: employee.id, idempotency_key: `emp:${employee.id}:seq:${sequence_version}:${event_type}`,
      actor_user_id: actor.id,
      payload: {
        employee_code: employee.employee_code, work_email: employee.work_email,
        github_username: employee.github_username, job_role: current.job_role,
        department_team: current.department_team, previous, current,
      },
    };
  }

  const hireEvents = employees.map((employee, i) =>
    makeEvent(employee, HIRED, employee.hired_at, 1, null, snapshot(employee), i));
  const allEvents = hireEvents.slice(0, -1);
  const changeRows = [
    [0, ROLE, 8, "15:05", { job_role: "QA Engineer" }],
    [0, EXITED, 9, "10:28", { employment_status: "EXITED", exit_date: today }],
    [1, EXITED, 6, "15:54", { employment_status: "EXITED", exit_date: "2026-12-06" }],
    [5, EXITED, 8, "14:00", { employment_status: "EXITED", exit_date: "2026-12-08" }],
    [6, EXITED, 9, "08:28", { employment_status: "EXITED", exit_date: today }],
    [3, TEAM, 9, "10:35", { department_team: "Product" }],
    [4, MANAGER, 6, "13:20", { manager_id: manager.id }],
    [7, LEAVE, 7, "15:15", { employment_status: "ON_LEAVE", leave_start_date: "2026-12-07" }],
    [10, ROLE, 6, "15:00", { job_role: "Software Engineer" }],
  ];
  for (const [index, type, day, time, update] of changeRows) {
    const employee = employees[index];
    const prior = allEvents.filter((event) => event.employee_id === employee.id).at(-1);
    allEvents.push(makeEvent(employee, type, at(day, time), prior.sequence_version + 1,
      prior.payload.current, { ...prior.payload.current, ...update }, allEvents.length + 1));
  }

  function mappedGrant(connector, job) {
    return rules.find((rule) => rule.connector_id === connector && rule.subject_value === job)?.target_grant;
  }

  function makeDeliveries(event) {
    return connectors.filter((connector) =>
      connector.status === "ENABLED" && connector.subscribed_events.includes(event.event_type)).map((connector, index) => {
      const num = Number(event.event_id.slice(-5));
      const exit = event.event_type === EXITED;
      const failure = exit && event.employee_id === pilot && connector.id === "github_org";
      const recentHire = event.event_type === HIRED && ["08", "09"].includes(event.occurred_at.slice(8, 10)) && event.employee_id !== pilot;
      const retrying = recentHire && connector.id === "github_org" && num % 3 === 0;
      const waiting = recentHire && (retrying || (num + index) % 4 === 0);
      const grantName = mappedGrant(connector.id, event.payload.current.job_role);
      const priorGrant = mappedGrant(connector.id, event.payload.previous?.job_role);
      const delivered = !failure && !waiting;
      const grant = exit && delivered ? "REVOKED" : "ACTIVE";
      const invitation = event.event_type === HIRED && recentHire && !waiting && connector.id === "github_org" && num % 2 === 0;
      const observation = invitation ? "PENDING_INVITE" : grant;
      return {
        id: uuid(2000 + num * 2 + index), event_id: event.event_id, employee_id: event.employee_id, connector_id: connector.id,
        operation_action: exit ? "REVOKE" : event.event_type === HIRED ? "PROVISION" : "RECONCILE",
        delivery_status: failure ? "FAILED" : retrying ? "RETRY_SCHEDULED" : waiting ? "PENDING" : "SUCCEEDED",
        attempt_count: failure ? 3 : retrying || delivered ? 1 : 0, max_attempts: 3,
        http_status: failure ? 503 : retrying ? 503 : delivered ? exit ? 204 : 200 : null,
        sanitized_error: failure || retrying ? "GitHub is temporarily unavailable." : null,
        created_at: event.occurred_at,
        last_attempted_at: failure ? minutesAfter(event.occurred_at, 6) : retrying || delivered ? minutesAfter(event.occurred_at, index + 1) : null,
        observed_access: !waiting && grantName ? [{
          grant_name: exit ? priorGrant ?? grantName : grantName, grant_status: observation, observed_state: observation,
        }] : [],
      };
    });
  }

  function eventAudit(event) {
    return {
      id: uuid(3000 + Number(event.event_id.slice(-5))), occurred_at: event.occurred_at, actor_label: actor.label,
      employee_id: event.employee_id, event_id: event.event_id, connector_id: null,
      action: event.event_type, outcome: "SUCCEEDED", details: { sequence_version: event.sequence_version },
    };
  }

  const deliveries = allEvents.flatMap(makeDeliveries);
  const audit = [
    ...allEvents.map(eventAudit),
    ...deliveries.filter((delivery) => !isPending(delivery.delivery_status)).map((delivery) => ({
      id: uuid(4000 + Number(delivery.id.slice(-5))), occurred_at: delivery.last_attempted_at,
      actor_label: "Outbox worker", employee_id: delivery.employee_id, event_id: delivery.event_id,
      connector_id: delivery.connector_id, action: "outbox.delivery", outcome: delivery.delivery_status,
      details: delivery.sanitized_error ? { sanitized_error: delivery.sanitized_error } : {},
    })),
  ];

  const employee = (id) => employees.find((entry) => entry.id === id);
  const connector = (id) => connectors.find((entry) => entry.id === id);
  const stagedEvent = hireEvents.at(-1);

  return {
    TYPES, at, today, asOf, pilot, manager, roles, connectors, subjectValues, rules, employees, stagedEmployee, stagedEvent,
    events: allEvents, deliveries, audit, employee, connector, makeDeliveries, eventAudit, isPending,
  };
})();
