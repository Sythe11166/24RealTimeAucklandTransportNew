"""Open questions past their date (docs/OPEN_QUESTIONS.md). Run at the start of a session. ISS-028 sat as "unverified: watch" for 15 days and was the
five-hour match time fault. It never stops a release: it only refuses to be quiet."""
import os,re,datetime as D
t=D.datetime.now(D.timezone(D.timedelta(hours=13))).date();s=open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'docs/OPEN_QUESTIONS.md')).read()
q=[(D.date.fromisoformat(m[1]),m[2],m[3]) for m in re.finditer(r'^\| (\d{4}-\d\d-\d\d) \| (.+?) \| (.+?) \|$',s.split('## Outside values')[0],re.M)]
late=[x for x in q if x[0]<=t];never=s.count('**never**')
for d,a,b in sorted(late):print('PAST ITS DATE',d,'·',a,'->',b)
print(f'{len(q)} open, {len(late)} past their date; {never} outside values never compared with a second source')
