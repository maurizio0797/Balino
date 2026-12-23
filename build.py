# Baut die Ein-Datei-Fassung ANIMORA_3D.html (läuft ohne Internet).
import re,os
d=os.path.dirname(os.path.abspath(__file__));rd=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+rd(m[1]).replace('</script','<\\/script')+'</script>',rd('index.html'))
s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+rd(m[1])+'</style>',s)
s=re.sub(r'(</title>)',r'\1<meta name="claude:search" content="ANIMORA ist ein deutsches Monster-Sammelspiel zum Anfassen: Dorf erkunden, Partner wählen, kämpfen, fangen. Gemalter 3D-Stil mit warmem Licht, spielbar auf Handy und Computer.">',s,1)
open(os.path.join(d,'ANIMORA_3D.html'),'w',encoding='utf-8').write(s)
