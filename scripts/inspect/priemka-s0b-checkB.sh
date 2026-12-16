#!/bin/bash
cd "$(dirname "$0")/../.."
c() { login=$1; shift; echo "##### $login"; node scripts/inspect/priemka-s0b-check.mjs "$login" "$@" 2>&1 | grep -E "ROUTE|BTN|TXT|CREATE|DENIED\?|Error|URL after" | cut -c1-330; }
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
echo ALLDONE
