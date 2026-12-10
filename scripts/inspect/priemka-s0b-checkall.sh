#!/bin/bash
cd "$(dirname "$0")/../.."
c() { login=$1; shift; echo "##### $login"; node scripts/inspect/priemka-s0b-check.mjs "$login" "$@" 2>&1 | grep -E "ROUTE|BTN|TXT|CREATE|DENIED\?|Error|URL after" | cut -c1-330; }
c pr-admin users+create sec/resource-role-models admin-audit-logs classification/journal loan-program-industries+create vedomstvo
c pr-kadrovik org-structure-mgmt employee-info positions departments
c pr-sotr-z loan-applications org-structure-mgmt
c pr-registrator incoming-documents+create outgoing-documents+create
c pr-ruk-a incoming-documents outgoing-documents internal-documents
c pr-ruk-b incoming-documents outgoing-documents internal-documents
c pr-isp-a1 incoming-documents outgoing-documents+create internal-documents+create
c pr-isp-a2 incoming-documents internal-documents
c pr-sotr-v outgoing-documents+create internal-documents
c pr-arhivarius archive-folders "archive-folders?section=queue" "archive-folders?section=borrowers" "archive-folders?section=references"
c pr-arh-a archive-folders "archive-folders?section=mine"
c pr-arh-b archive-folders "archive-folders?section=mine"
c pr-arh-v archive-folders "archive-folders?section=mine"
c pr-zav-r tasks task-rules
c pr-r-a tasks
c pr-r-b tasks
c pr-r-v tasks
c pr-kur-p tasks collection
c pr-otch-vse fo-reports report/run
c pr-otch-sbor fo-reports report/run
c pr-otch-a fo-reports report/run
c pr-otch-b fo-reports report/run
c pr-dash-ruk dashboard
c pr-dash-kur-a dashboard
c pr-an-kur borrowers reporting-periods analysis-schedule
c pr-an-otdel analysis-methodologies analysis-report-lines loan-applications
echo ALLDONE
