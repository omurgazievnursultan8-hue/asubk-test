#!/bin/bash
cd "$(dirname "$0")/../.."
c() { login=$1; shift; echo "##### $login"; node scripts/inspect/priemka-s0b-check.mjs "$login" "$@" 2>&1 | grep -E "ROUTE|BTN|TXT|CREATE|DENIED\?|Error|URL after" | cut -c1-330; }
c pr-dash-ruk dashboard
c pr-dash-kur-a dashboard
c pr-an-kur borrowers reporting-periods analysis-schedule
c pr-an-otdel analysis-methodologies analysis-report-lines loan-applications
echo ALLDONE
