# DRIVER: dagliga pushpåminnelser via Firebase

Status: förberett, men inte anslutet till ett Firebase-projekt. Funktionen är dold tills konfiguration och backend är klara.

1. Skapa ett separat Firebase-projekt för DRIVER. Aktivera inte Google Analytics om det inte behövs. Välj en europeisk Firestore-region och aktivera anonym Firebase Authentication. Lägg till den publicerade GitHub Pages-domänen (kristianberglin-swe.github.io) i Authentication > Settings > Authorized domains.
2. Registrera en webbapp i projektet, utan Firebase Hosting. Kopiera endast publik Firebase-webbkonfiguration (apiKey, authDomain, projectId, messagingSenderId, appId etc.). Skapa även ett Web Push-nyckelpar i Project Settings > Cloud Messaging > Web configuration och kopiera den publika VAPID-nyckeln. Lägg inte servicekontonyckel eller privat VAPID-nyckel i GitHub.
3. Schemalagda Cloud Functions kräver Blaze (betalningskonto). Kontrollera priserna, godkänn betalningsplanen separat och sätt budgetvarningar innan du distribuerar. Budgetvarningar är inte ett kostnadstak. Begränsa också instanser och kontrollera loggar.
4. Från katalogen firebase-backend: installera functions-beroenden (`cd functions && npm install && npm test && cd ..`), välj rätt **nytt separat DRIVER-projekt** i Firebase CLI och distribuera functions + Firestore-regler. Regelfilen nekar all direkt databasåtkomst; deploya den aldrig över en annan befintlig databas med egna regler.
5. Kontrollera App Check och missbruksskydd innan allmän publicering, särskilt för klientens callable endpoint. Anonyma enheter ska inte ha åtkomst till varandras pushadresser; Functions verifierar auth och använder Admin SDK. Inga elevresultat skickas till Firebase.
6. När backend är driftsatt: fyll i firebase-reminders-config.js med den publika webbkonfigurationen och VAPID-nyckeln. Sätt enabled: true. Testa på Android och iPhone. På iPhone: lägg sidan på hemskärmen, öppna appen där och aktivera notiser.
7. Testa aktivering, tid, testnotis när appen är stängd, ändrad tid, stäng av, avvisad behörighet samt tidszon/sommartid. Schemaläggaren kör ungefär var femte minut, och systemets notisinställningar kan fördröja eller blockera leverans. 

Firebase-dokumentation: https://firebase.google.com/docs/cloud-messaging/web/get-started
https://firebase.google.com/docs/functions/schedule-functions
https://firebase.google.com/docs/auth/web/anonymous-auth
