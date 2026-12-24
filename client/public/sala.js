'use strict';
// Each stage has two possible actions, an expert rationale and a correct answer.
// The numeric order is stable across translations, so locale changes preserve attempts.
const packs={
es:{
 ui:['Sala de incidentes','Practica con registros ficticios. Elige cómo actuar, revisa las consecuencias y contrasta tus decisiones con el criterio de respuesta. No introduzcas datos reales.','Visitante','Perfil local','Caso','Decisión','Adecuada','Revisar','Siguiente','Resultado','Repetir caso','Bitácora de decisiones','Uso personal en la plataforma. Sin permiso para extraer, redistribuir o integrar el material original.','Solo en este navegador. El token identifica tus respuestas sin nombre ni correo. Guárdalo ahora. Si lo pierdes o borras el almacenamiento, no podrás recuperarlo.','Crear token','Token existente','Entrar','Cerrar sesión','Eliminar perfil','¿Eliminar el perfil local y su progreso?','No se pudo abrir o guardar el perfil. Verifica el token y el almacenamiento.','Decisiones correctas','Siguiente caso','Volver al campus','Las respuestas de la sesión son formativas. Verifica los procedimientos de tu organización antes de actuar.','Abre un caso para comenzar.','Tu decisión'],
 cases:[
 ['Exposición de documentos','09:10 · Una carpeta de becas admite lectura pública.\n09:12 · No hay confirmación de descargas. Eres responsable autorizado del recurso.',
 ['¿Qué haces primero?','Restringir el acceso y documentar el cambio','Esperar hasta confirmar una lectura externa','La lectura pública sigue siendo posible durante la espera. Contén la exposición, registra hora y alcance y conserva los registros autorizados.'],
 ['¿Qué incluyes en el parte de privacidad?','Una copia de todos los expedientes','Identificador del recurso, intervalo y hechos confirmados','Duplicar archivos expone a más personas. Escala al responsable de privacidad con evidencia mínima y distingue acceso posible de acceso observado.'],
 ['¿Qué comprueba la recuperación?','Una prueba con rol autorizado y otra sin permiso','Que el propietario aún puede abrir la carpeta','La comprobación positiva confirma continuidad. La negativa verifica que las personas ajenas ya no pueden leer. Registra ambas.']],
 ['Interrupción de un servicio','11:04 · Tras una actualización, 18 de 20 solicitudes fallan.\n11:07 · El último estado estable está disponible. Hay un procedimiento de reversión aprobado.',
 ['¿Qué señal priorizas?','Las visitas totales del mes','La tasa de fallos y los usuarios afectados','18 de 20 equivale al 90 % en la muestra observada. Mide el alcance y la ventana antes de extrapolar.'],
 ['¿Cómo limitas el impacto?','Detener el despliegue y aplicar la reversión autorizada','Aplicar varios cambios simultáneos sin registrar','Una reversión conocida y autorizada permite comparar con la línea base. Cambiar varias variables dificulta atribuir la recuperación.'],
 ['¿Cuándo declaras estabilidad?','Al recibir una única solicitud correcta','Tras comprobar operaciones críticas y errores durante la ventana acordada','Una sola respuesta puede ocultar fallos intermitentes. Comprueba también las operaciones acumuladas y asigna seguimiento.']],
 ['Denuncias coordinadas','16:00 · Llegan 120 avisos casi idénticos sobre una publicación.\n16:06 · Aún falta contexto lingüístico. La política exige revisar el contenido antes de sancionar.',
 ['¿Cómo interpretas el volumen?','Como señal para priorizar la revisión','Como prueba suficiente de infracción','Los avisos pueden depender unos de otros. Contrasta el contenido y la norma aplicable. La cantidad no demuestra daño.'],
 ['Una expresión admite dos lecturas. ¿Cómo procedes?','Aplicar automáticamente la sanción más grave','Pedir revisión lingüística y documentar la duda','Una revisión contextual reduce el riesgo de sancionar una cita o una expresión local. Valora aparte cualquier peligro urgente.'],
 ['¿Qué debe contener la comunicación final?','Razón, norma y vía de apelación sin identificar denunciantes','Identidades de quienes avisaron','La persona afectada necesita una explicación y recurso. Revelar identidades añade riesgo sin mejorar la decisión.']]
 ]},
en:{
 ui:['Incident room','Practise with fictional records. Choose a response, examine its consequences and compare your decisions with the review. Do not enter real data.','Guest','Local profile','Case','Decision','Appropriate','Review','Continue','Result','Retry case','Decision log','For personal use on the platform only. No permission to extract, redistribute or integrate original material.','This browser only. The token links your answers without a name or email. Save it now. Loss of the token or browser storage prevents recovery.','Create token','Existing token','Sign in','Sign out','Delete profile','Delete this local profile and progress?','Could not open or save the profile. Check token and storage.','Correct decisions','Next case','Back to campus','This simulation is for training. Check your organisation’s procedures before taking action.','Open a case to start.','Your decision'],
 cases:[
 ['Document exposure','09:10 · A scholarship folder permits public reading.\n09:12 · No download is confirmed. You are the authorised resource owner.',
 ['What comes first?','Restrict access and record the change','Wait for proof of external access','Waiting leaves the exposure open. Record the time and scope and preserve authorised logs.'],
 ['What belongs in the privacy report?','A copy of every application','Resource identifier, time window and confirmed facts','Copies create more exposure. Escalate with minimal evidence and distinguish possible access from observed access.'],
 ['How do you verify recovery?','Test an authorised role and one without permission','Check only the owner can still open the folder','A positive check confirms continuity. A negative check confirms unauthorised readers are blocked. Record both.']],
 ['Service interruption','11:04 · After an update, 18 of 20 requests fail.\n11:07 · The last stable state is available. The rollback procedure is approved.',
 ['Which signal comes first?','Total monthly visits','Failure rate and affected users','18 out of 20 is 90% in this sample. Measure the window and affected population before extrapolating.'],
 ['How do you limit impact?','Pause rollout and follow the authorised rollback','Make several unrecorded changes at once','A known rollback allows comparison with the baseline. Multiple changes make attribution harder.'],
 ['When is the service stable?','After one successful request','After checking critical tasks and errors over the agreed window','A single success can hide intermittent failures. Check backlogs too and assign follow-up.']],
 ['Coordinated reporting','16:00 · 120 near-identical reports target one post.\n16:06 · Language context is missing. Policy requires review before enforcement.',
 ['How do you interpret the volume?','Prioritise the review','Treat the volume as proof','Reports may be correlated. Check the content and the policy. Volume alone does not establish harm.'],
 ['A phrase has two meanings. What now?','Automatically impose the harshest sanction','Request language review and document uncertainty','Context helps distinguish a quotation or idiom from a violation. Assess urgent danger separately.'],
 ['What goes into the final notice?','Reason, rule and appeal route without identifying reporters','The names of reporters','Provide an explanation and recourse. Disclosing identities adds risk without improving the decision.']]
 ]},
pt:{
 ui:['Sala de incidentes','Pratique com registros fictícios. Escolha uma resposta, examine as consequências e compare suas decisões com a análise. Não insira dados reais.','Visitante','Perfil local','Caso','Decisão','Adequada','Revisar','Continuar','Resultado','Refazer caso','Histórico de decisões','Uso pessoal na plataforma. Não é permitida a extração, redistribuição ou integração do material original.','Somente neste navegador. O token identifica as respostas sem nome nem e-mail. Guarde agora. Se perder o token ou apagar o armazenamento, não será possível recuperá-lo.','Criar token','Token existente','Entrar','Sair','Excluir perfil','Excluir este perfil local e o progresso?','Não foi possível abrir ou salvar o perfil. Confira o token e o armazenamento.','Decisões corretas','Próximo caso','Voltar ao campus','Simulação educativa. Consulte os procedimentos da sua organização antes de agir.','Abra um caso para começar.','Sua decisão'],
 cases:[
 ['Exposição de documentos','09:10 · Uma pasta de bolsas permite leitura pública.\n09:12 · Nenhum download foi confirmado. Você é responsável autorizado pelo recurso.',
 ['Por onde começar?','Restringir o acesso e registrar a mudança','Esperar prova de leitura externa','Durante a espera a exposição continua. Registre horário e alcance e preserve os registros autorizados.'],
 ['O que incluir no relato de privacidade?','Cópias de todas as solicitações','Identificador, intervalo de tempo e fatos confirmados','Cópias aumentam a exposição. Encaminhe evidências mínimas e separe acesso possível de acesso observado.'],
 ['Como verificar a recuperação?','Testar um perfil autorizado e um sem permissão','Verificar apenas se o proprietário ainda tem acesso','Um teste confirma a continuidade e o outro confirma o bloqueio de acesso indevido. Registre os dois.']],
 ['Interrupção do serviço','11:04 · Após atualização, 18 de 20 solicitações falham.\n11:07 · A versão estável está disponível e há procedimento aprovado de reversão.',
 ['Qual sinal priorizar?','Visitas totais do mês','Taxa de falhas e usuários afetados','18 de 20 representam 90% nessa amostra. Meça o intervalo e o alcance antes de generalizar.'],
 ['Como limitar o impacto?','Pausar a implantação e seguir a reversão autorizada','Fazer várias mudanças sem registrar','A reversão conhecida permite comparar com a referência. Mudanças simultâneas dificultam a análise.'],
 ['Quando declarar estabilidade?','Após uma solicitação funcionar','Após verificar operações críticas e erros no período combinado','Um sucesso pode ocultar falhas intermitentes. Verifique tarefas pendentes e atribua o acompanhamento.']],
 ['Denúncias coordenadas','16:00 · Chegam 120 denúncias quase idênticas sobre uma publicação.\n16:06 · Falta contexto linguístico. A política exige análise antes de uma sanção.',
 ['Como interpretar o volume?','Priorizar a análise','Considerar o volume uma prova','As denúncias podem estar relacionadas. Avalie o conteúdo e a política. O volume sozinho não comprova dano.'],
 ['Uma expressão tem dois sentidos. Como agir?','Aplicar automaticamente a sanção mais grave','Pedir revisão linguística e registrar a dúvida','O contexto ajuda a identificar citações e expressões locais. Avalie riscos urgentes separadamente.'],
 ['O que incluir na comunicação final?','Motivo, regra e via de recurso sem identificar denunciantes','Os nomes dos denunciantes','Ofereça explicação e recurso. Revelar identidades acrescenta risco sem melhorar a decisão.']]
 ]}
};
const $=id=>document.getElementById(id);
const keys=[[0,1,0],[1,0,1],[0,1,0]];
const requested=new URLSearchParams(location.search).get('lang');
$('lang').value=Object.hasOwn(packs,requested)?requested:'es';
let attempt=[[],[],[]],index=0,stage=0,id='',warning=false;
const pack=()=>packs[$('lang').value];
const count=i=>attempt[i].filter((v,j)=>keys[i][j]===v).length;
function save(){
  if(!id)return;
  try{localStorage.setItem(id,JSON.stringify(attempt));warning=false}
  catch{warning=true}
}
function select(i){
  index=i;stage=attempt[i].length;
  draw();$('work').focus();
}
function draw(){
  const {ui:t,cases}=pack(),c=cases[index],work=$('work');
  document.documentElement.lang=$('lang').value;
  document.title='Secure T · '+t[0];
  for(const [name,n] of Object.entries({title:0,lede:1,rights:12,policy:13,create:14,prompt:15,open:16,exit:17,erase:18}))$(name).textContent=t[n];
  $('back').setAttribute('aria-label',t[23]);
  $('session').textContent=warning?t[20]:id?t[3]:t[2];
  $('progress').value=attempt.flat().length;
  $('score').textContent=t[21]+' '+keys.reduce((sum,k,i)=>sum+count(i),0)+' / 9';
  $('cases').replaceChildren();
  cases.forEach((v,i)=>{
    const b=document.createElement('button');
    b.setAttribute('aria-current',String(i===index));
    b.innerHTML='<small>'+t[4]+' 0'+(i+1)+'　·　'+attempt[i].length+'/3</small>'+v[0];
    b.onclick=()=>select(i);
    $('cases').append(b);
  });
  work.innerHTML='<small>'+t[4]+' 0'+(index+1)+'</small><h2>'+c[0]+'</h2><p class="evidence">'+c[1]+'</p>';
  if(stage<3){
    const q=c[stage+2],answer=attempt[index][stage],key=keys[index][stage];
    work.innerHTML+='<small>'+t[5]+' '+(stage+1)+' / 3</small><h3>'+q[0]+'</h3>';
    for(let i=0;i<2;i++){
      const b=document.createElement('button');
      b.className='choice';b.textContent=(i?'B　':'A　')+q[i+1];
      if(answer!==undefined){
        b.disabled=true;
        if(i===key)b.classList.add('good');
        else if(i===answer)b.classList.add('bad');
      }
      b.onclick=()=>{
        if(attempt[index].length!==stage)return;
        attempt[index].push(i);save();draw();$('analysis').focus();
      };
      work.append(b);
    }
    if(answer!==undefined){
      const p=document.createElement('p');
      p.id='analysis';p.tabIndex=-1;
      p.textContent=(answer===key?t[6]:t[7])+' · '+q[3];
      work.append(p);
      const b=document.createElement('button');
      b.className='next';b.textContent=t[8]+' →';
      b.onclick=()=>{stage++;draw();work.focus()};
      work.append(b);
    }
  }else{
    work.innerHTML+='<h3>'+t[9]+' · '+count(index)+' / 3</h3><p>'+t[24]+'</p><button id="retry">'+t[10]+'</button> <button class="next" id="next">'+t[22]+' →</button>';
    $('retry').onclick=()=>{attempt[index]=[];save();select(index)};
    $('next').onclick=()=>select((index+1)%3);
  }
  const lines=attempt.flatMap((answers,i)=>answers.map((answer,j)=>{
    const q=cases[i][j+2];
    return '<li><strong>'+cases[i][0]+' · '+q[0]+'</strong><br>'+t[26]+' · '+q[answer+1]+'<br><small>'+(keys[i][j]===answer?t[6]:t[7])+'</small> '+q[3]+'</li>';
  }));
  $('review').innerHTML='<details><summary>'+t[11]+' ('+lines.length+')</summary>'+(lines.length?'<ol>'+lines.join('')+'</ol>':t[25])+'</details>';
}
$('lang').onchange=draw;
const dialog=$('access');
function controls(){
  $('login').hidden=!!id;$('active').hidden=!id;
}
$('profile').onclick=()=>{controls();dialog.showModal()};
dialog.onclose=()=>{$('newKey').hidden=true;$('newKey').value=$('key').value=$('notice').textContent=''};
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
async function auth(create){
  if(dialog.dataset.busy)return;
  dialog.dataset.busy='1';
  try{
    const token=create?hex(crypto.getRandomValues(new Uint8Array(16))):$('key').value.trim().toLowerCase();
    if(!/^[a-f0-9]{32}$/.test(token))throw Error();
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
    const key='secure-t.studio.v1.'+hex(new Uint8Array(hash));
    if(!dialog.open)return;
    if(create){
      localStorage.setItem(key,JSON.stringify(attempt));
      $('newKey').hidden=false;$('newKey').value=token;
    }else{
      const data=JSON.parse(localStorage.getItem(key));
      if(!Array.isArray(data)||data.length!==3||!data.every(row=>Array.isArray(row)&&row.length<=3&&row.every(x=>x===1||x===0)))throw Error();
      attempt=data;
    }
    $('key').value=$('notice').textContent='';id=key;warning=false;controls();
    index=attempt.findIndex(a=>a.length<3);if(index<0)index=0;stage=attempt[index].length;
    draw();
    if(create)$('newKey').select();else dialog.close();
  }catch{$('notice').textContent=pack().ui[20]}
  finally{delete dialog.dataset.busy}
}
$('create').onclick=()=>auth(true);
$('login').onsubmit=e=>{e.preventDefault();auth(false)};
$('exit').onclick=()=>{attempt=[[],[],[]];id='';warning=false;dialog.close();select(0)};
$('erase').onclick=()=>{
  if(!confirm(pack().ui[19]))return;
  try{localStorage.removeItem(id);$('exit').click()}catch{$('notice').textContent=pack().ui[20]}
};
draw();
