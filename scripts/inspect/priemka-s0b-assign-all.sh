#!/bin/bash
# additive role assignment for pr-* test accounts (own admin profile)
cd "$(dirname "$0")/../.."
B="ui-minimal priemka-read-refs"
run() { login=$1; shift; echo "=== $login: $*"; node scripts/inspect/priemka-s0b-roles.mjs "$login" $B "$@" 2>&1 | grep -E "after OK|fail|before OK" | cut -c1-300; }
run pr-kadrovik org-structure-hr
run pr-sotr-z loan-application-viewer org-structure-viewer
run pr-registrator docflow-clerk incoming-document-clerk outgoing-doc-admin
run pr-ruk-a docflow-internal-employee incom-doc-reader outgoing-doc-reader
run pr-ruk-b docflow-internal-employee incom-doc-reader outgoing-doc-reader
run pr-isp-a1 docflow-internal-employee incom-doc-reader outgoing-doc-admin
run pr-isp-a2 docflow-internal-employee incom-doc-reader
run pr-sotr-v docflow-internal-employee outgoing-doc-admin
run pr-arhivarius docflow-archivist archivist
run pr-arh-a archive-reader docflow-internal-employee
run pr-arh-b archive-reader docflow-internal-employee
run pr-arh-v archive-reader docflow-internal-employee
run pr-zav-r tasks-user curatorship-head
run pr-r-a tasks-user
run pr-r-b tasks-user
run pr-r-v tasks-user
run pr-kur-p tasks-user curatorship-worker debt-collection-viewer
run pr-otch-vse fo-portfolio-reports report-run flowui-filter
run pr-otch-sbor report-run flowui-filter fo-applications-personal
run pr-otch-a fo-applications-department report-run
run pr-otch-b fo-applications-department report-run
run pr-dash-ruk dashboard-all-viewer dashboard-workspace
run pr-dash-kur-a dashboard-workspace curatorship-worker dashboard-loan-state-report-reader
run pr-an-kur analysis-curator
run pr-an-otdel analysis-methodologist loan-application-department
echo ALLDONE
