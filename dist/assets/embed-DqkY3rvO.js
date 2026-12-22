const x={boletas:"tickets",entradas:"tickets",tickets:"tickets","como-llegar":"mapa",ubicacion:"mapa",mapa:"mapa","mapa-evento":"mapa_evento",plano:"mapa_evento",mapa_evento:"mapa_evento",ponentes:"speakers",speakers:"speakers",patrocinadores:"sponsors",sponsors:"sponsors",expositores:"expositores",directorio:"expositores",premios:"recompensas",recompensas:"recompensas",preguntas:"faq",faq:"faq","cuenta-regresiva":"countdown",countdown:"countdown",informacion:"info",info:"info"},A={tickets:"boletas",mapa:"como-llegar",mapa_evento:"mapa-evento",speakers:"ponentes",sponsors:"patrocinadores",expositores:"directorio",recompensas:"premios",faq:"preguntas",countdown:"cuenta-regresiva",info:"informacion"},D=["tickets","info","direccion","titulo","descripcion","galeria_evento","links","mapa","mapa_evento","expositores","recompensas"],j=[{seccion:"espacio",label:"Espacio del evento",nota:"El calendario de charlas, stands, competencias y shows."},{seccion:"torneo",label:"Llaves del torneo",nota:"El bracket o la tabla de la liga, en vivo."},{seccion:"torneos",label:"Torneos y campeones",nota:"Cada torneo con su ganador y los equipos que jugaron."},{seccion:"ranking",label:"Ranking de expositores",nota:"Quién dio más puntos en su stand. Sólo empresas, nunca asistentes."},{seccion:"directorio",label:"Directorio de expositores",nota:"Las marcas del evento con su stand y su cronograma."},{seccion:"mapa-evento",label:"Mapa del evento",nota:"El plano con los stands y las actividades ubicadas."},{seccion:"como-llegar",label:"Cómo llegar",nota:"La dirección del evento sobre Google Maps."},{seccion:"rueda-inscripcion",label:"Inscripción a la rueda",nota:"Con el código de su boleta, cada persona se inscribe como comprador o vendedor y ve sus citas."},{seccion:"boletas",label:"Boletas",nota:"Los tipos de entrada con su precio. Comprar abre GESTEK aparte."}],C=[{value:"gestek",label:"La página de GESTEK",resumen:"El evento vive aquí.",detalle:"La página que armas en este editor es la del evento. No necesitas web propia ni tocar nada más.",pideUrl:!1},{value:"externa",label:"Mi propia web",resumen:"El enlace lleva a tu sitio.",detalle:"Ya tienes la página del evento hecha en otro sitio. GESTEK se queda con la gestión —boletas, asistentes, check-in— y quien llegue por aquí sale a tu web.",pideUrl:!0},{value:"iframe",label:"Mi web, con GESTEK dentro",resumen:"Tu sitio, nuestras secciones.",detalle:"Tu página, pero las boletas, la agenda, el mapa o el torneo se sirven desde GESTEK incrustados y se actualizan solos. Copia el código de cada sección abajo y pégalo en tu web.",pideUrl:!0}],I=[{value:"auto",label:"Seguir al sitio que lo incrusta"},{value:"claro",label:"Siempre claro"},{value:"oscuro",label:"Siempre oscuro"}],_="Si tu web es clara, elige «Siempre claro»: sin eso la sección se ve como la página del evento, que es oscura.",q=[{clave:"no-tocar-el-script",ambito:["seccion","boton"],titulo:"Pégalo entero, sin quitarle el script",detalle:"Esas líneas hacen tres cosas: ajustan el alto, copian la tipografía y el tema de tu web, y sacan el pago a una pestaña. Sin ellas la sección sale cortada y quien intente pagar se queda mirando."},{clave:"volver-a-pegar",ambito:["seccion","boton"],titulo:"Si rediseñas tu web, vuelve a copiar el código",detalle:"El código lleva dentro una copia de nuestro script: el que pegaste hace meses es el de entonces, y las mejoras posteriores no le llegan solas."},{clave:"tema-claro",ambito:["seccion"],titulo:"¿Tu web es clara? Elige «Tema → Siempre claro»",detalle:"Con «Seguir al sitio» la sección se ve como la página del evento, que es oscura, salvo que tu web nos diga su color — cosa que sólo hace si pegaste el código completo y reciente.",cuando:a=>a.tema==="auto"},{clave:"sin-alto-fijo",ambito:["seccion"],titulo:"No lo encierres en una caja de alto fijo",detalle:"El recuadro crece solo cuando alguien abre el formulario. Si el contenedor de tu web tiene un alto fijo o `overflow: hidden`, el formulario queda cortado justo cuando se está usando.",cuando:a=>a.autoAlto},{clave:"una-por-pagina",ambito:["seccion"],titulo:"Una misma sección, una sola vez por página",detalle:"El código identifica el recuadro por un nombre que sale del evento y de la sección. Dos copias de la misma sección en la misma página comparten ese nombre, y el ajuste de alto se lo lleva sólo la primera."},{clave:"sin-script",ambito:["seccion"],titulo:"Si tu gestor de páginas no deja pegar <script>",detalle:"Algunos bloques de «insertar web» (Notion, ciertos Wix) sólo aceptan el recuadro. Entonces: pon un alto inicial generoso y fija el tema a mano — sin script no podemos saber ni cuánto ocupa ni de qué color es tu página."},{clave:"pago-en-pestana",ambito:["seccion","boton"],titulo:"El pago abre una pestaña, y tiene que ser así",detalle:"El formulario y la reserva gratuita ocurren dentro de tu web. El cobro no: las pasarelas se niegan a cargarse dentro de un recuadro ajeno (3-D Secure, cookies de terceros). Para entonces la boleta ya está creada y no se pierde nada de lo escrito."},{clave:"boton-sin-script",ambito:["boton"],titulo:"Si tu gestor de páginas no deja pegar <script>, no hay botón",detalle:"Aquí el script no es un extra: es lo que dibuja el botón y abre la ventana. En Notion o en bloques de «insertar web» que sólo aceptan un recuadro, usa la exportación de la sección «Boletas» en vez del botón."},{clave:"boton-color-de-tu-web",ambito:["boton"],titulo:"El formulario se pone del color de tu página",detalle:"El script mide el fondo real de tu web y el formulario se ve claro u oscuro como ella. Si pegaste el código hace meses, el tuyo no hace eso todavía: vuelve a copiarlo. Sin ese aviso el formulario se ve como la página del evento, que es oscura."},{clave:"boton-guardalo",ambito:["boton"],titulo:"Guárdalo antes de copiarlo",detalle:"Un botón guardado se puede volver a copiar tal cual meses después —para otra página, o si rehaces tu web— y además te dice cuánta gente entró por él. Sin guardarlo, el código se copia y se olvida, y reconstruirlo de memoria sale distinto cada vez."}];function M(a={},e="seccion"){return q.filter(o=>(o.ambito||["seccion"]).includes(e)&&(!o.cuando||o.cuando(a)))}function y(a,e){return`gestek-${String(a||"evento")}-${String(e||"seccion")}`.toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/-+/g,"-").slice(0,60)}function h({origin:a,slug:e,seccion:o,tema:n="auto",fondo:s="transparente",fid:t}){const r=`${a||(typeof window<"u"?window.location.origin:"")}/embed/${encodeURIComponent(e)}/${encodeURIComponent(o)}`,i=new URLSearchParams;n&&n!=="auto"&&i.set("tema",n),s&&s!=="transparente"&&i.set("fondo",s),t&&i.set("fid",t);const l=i.toString();return l?`${r}?${l}`:r}function T({origin:a,slug:e,seccion:o,titulo:n,tema:s="auto",fondo:t="transparente",alto:r=600,autoAlto:i=!0,heredarEstilo:l=!0}){const c=y(e,o),w=h({origin:a,slug:e,seccion:o,tema:s,fondo:t,fid:c}),d=a||(typeof window<"u"?window.location.origin:""),E=d?`'${d}'`:"'*'",S=String(n||"Sección del evento").replace(/"/g,"'");return`${`<iframe id="${c}"
        src="${w}"
        title="${S}"
        height="${r}"
        loading="lazy"
        style="width:100%;border:0;display:block;overflow:hidden"
        scrolling="no"></iframe>`}
<script>
(function () {
  var f = document.getElementById('${c}');
  if (!f) return;
${l?`  /* El fondo de VERDAD detrás del recuadro: se sube por los padres hasta el
     primero que pinte algo, porque un div sin fondo dentro de una seccion
     azul es azul y preguntarle a el solo devuelve rgba(0,0,0,0).
     Con esto el formulario se pinta con el tema de ESTA pagina y no con el
     del sistema operativo de quien mira: son dos cosas que no tienen por que
     coincidir, y cuando no coinciden el formulario sale ilegible. */
  function partes(c) {
    /* Sin expresion regular a proposito: este trozo viaja pegado dentro de una
       plantilla, y una barra invertida de mas o de menos por el camino lo
       deja como un patron que no casa con nada y que falla en silencio.
       getComputedStyle siempre devuelve "rgb(r, g, b)" o "rgba(r, g, b, a)",
       asi que partir por lo que no es numero basta y no se puede romper. */
    var i = c.indexOf('(');
    if (i < 0) return null;
    var v = c.slice(i + 1, c.indexOf(')')).split(/[^0-9.]+/).filter(Boolean).map(Number);
    return v.length >= 3 ? v : null;
  }
  function fondoDeAqui() {
    var n = f, i = 0;
    while (n && i++ < 30) {
      var v = partes(getComputedStyle(n).backgroundColor || '');
      /* Casi transparente es transparente: un velo al 5% no manda sobre lo que
         hay debajo, y tomarlo por el fondo da el color equivocado. */
      if (v && (v.length < 4 || v[3] > 0.5)) return v;
      n = n.parentElement;
    }
    return null;
  }
  function esquemaDeAqui() {
    var v = fondoDeAqui();
    if (!v) return null;
    function l(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return (0.2126 * l(v[0]) + 0.7152 * l(v[1]) + 0.0722 * l(v[2])) < 0.18 ? 'oscuro' : 'claro';
  }
  function estilo() {
    try {
      f.contentWindow.postMessage({
        gestek: 'estilo', fid: '${c}',
        fuente: getComputedStyle(document.body).fontFamily,
        esquema: esquemaDeAqui()
      }, ${E});
    } catch (e) {}
  }
  f.addEventListener('load', estilo);
`:""}  window.addEventListener('message', function (e) {
${d?`    /* Sólo se escucha a nuestro iframe. Sin esto, cualquier otro script de
       esta página -una etiqueta de publicidad, un chat de soporte- podría
       mandar un mensaje con este mismo id y hacer que se abra la URL que
       quisiera, a nombre de quien puso el snippet. */
    if (e.origin !== '${d}') return;
`:""}    var d = e.data;
    if (!d || d.fid !== '${c}') return;
${i?`    if (d.gestek === 'alto') { f.style.height = d.alto + 'px'; }
`:""}${l?`    if (d.gestek === 'pide-estilo') { estilo(); }
`:""}    /* El pago sale a una pestaña de verdad. Un checkout dentro de un iframe
       de otro dominio se rompe por las cookies de terceros, por el 3-D Secure
       -que se niega a cargarse enmarcado- y por la redirección de vuelta de la
       pasarela, que aterrizaría dentro del recuadro. */
    if (d.gestek === 'abrir' && d.url) {
      window.open(d.url, '_blank', 'noopener,noreferrer');
    }
  });
})();
<\/script>`}const u={sm:{padding:"8px 16px",fuente:"14px"},md:{padding:"12px 22px",fuente:"15px"},lg:{padding:"16px 30px",fuente:"17px"}},p=[{clave:"brillo",label:"Se aclara",desc:"Lo de siempre. No mueve nada de la página.",hover:{filter:"brightness(1.08)"}},{clave:"elevar",label:"Se levanta",desc:"Sube un poco y la sombra crece.",hover:{transform:"translateY(-2px)",filter:"brightness(1.04)"}},{clave:"crecer",label:"Crece",desc:"Se agranda un 4 %.",hover:{transform:"scale(1.04)"}},{clave:"latir",label:"Late",desc:"Pulsa solo, sin que nadie pase por encima. Llama la atención — y cansa si hay más cosas moviéndose.",hover:{filter:"brightness(1.08)"},pulso:!0},{clave:"no",label:"Nada",desc:"Ni se aclara. Para webs con su propio estilo de botones.",hover:{}}],B=a=>p.find(e=>e.clave===a)||p[0],g=[{clave:"boleta",attr:"boleta",def:""},{clave:"origen",attr:"origen",def:""},{clave:"sesion",attr:"sesion",def:""},{clave:"texto",attr:"texto",def:"Registrarme",siempre:!0},{clave:"color",attr:"color",def:"#E0B12B",siempre:!0},{clave:"color2",attr:"color-2",def:""},{clave:"gradiente",attr:"gradiente",def:"135deg"},{clave:"colorTexto",attr:"color-texto",def:"#12100B",siempre:!0},{clave:"radio",attr:"radio",def:"12",siempre:!0},{clave:"borde",attr:"borde",def:"0"},{clave:"colorBorde",attr:"color-borde",def:"transparent"},{clave:"sombra",attr:"sombra",def:"md"},{clave:"tamano",attr:"tamano",def:"md",siempre:!0},{clave:"ancho",attr:"ancho",def:"auto"},{clave:"animacion",attr:"animacion",def:"brillo"},{clave:"titulo",attr:"titulo",def:"Registro"}],v=Object.fromEntries(g.map(a=>[a.clave,a.def]));function b(a={}){const e={...v,...a};return e.sesion&&(e.boleta=""),g.filter(o=>o.siempre||e[o.clave]!==""&&e[o.clave]!=null&&String(e[o.clave])!==String(o.def)).map(o=>({attr:o.attr,valor:String(e[o.clave]??o.def)}))}function f(){if(typeof window>"u")return!1;try{return window.parent&&window.parent!==window}catch{return!0}}function $(a,e={},o=""){if(!f())return!1;try{return window.parent.postMessage({gestek:a,fid:o,...e},"*"),!0}catch{return!1}}function L(a,e=""){return a?(f()&&$("abrir",{url:a},e)||(window.location.href=a),!0):!1}function N({origin:a,slug:e,...o}){const n=a||(typeof window<"u"?window.location.origin:""),s=(r,i)=>`
        data-${r}="${String(i).replace(/"/g,"&quot;")}"`,t=[{attr:"gestek-evento",valor:e},...b(o)].map(r=>s(r.attr,r.valor)).join("");return`<script src="${n}/widget.js"${t}><\/script>`}function O({origin:a,slug:e,...o}){const n=a||(typeof window<"u"?window.location.origin:"");return`<!-- donde quieras que salga el botón -->
<div ${[{attr:"gestek-registro",valor:e},...b(o)].map(t=>`data-${t.attr}="${String(t.valor).replace(/"/g,"&quot;")}"`).join(`
     `)}></div>

<!-- una sola vez, al final de la página -->
<script src="${n}/widget.js"><\/script>`}const m={no:"none",sm:"0 1px 2px rgba(0,0,0,.16)",md:"0 6px 16px rgba(0,0,0,.20)",lg:"0 14px 34px rgba(0,0,0,.28)"};function G(a={}){const e={...v,...a},o=u[e.tamano]||u.md;return{display:e.ancho==="completo"?"block":"inline-block",width:e.ancho==="completo"?"100%":"auto",padding:o.padding,fontSize:o.fuente,fontWeight:600,lineHeight:1.2,color:e.colorTexto,background:e.color2?`linear-gradient(${e.gradiente||"135deg"}, ${e.color}, ${e.color2})`:e.color,border:`${parseInt(e.borde,10)||0}px solid ${e.colorBorde||"transparent"}`,borderRadius:`${parseInt(e.radio,10)||0}px`,boxShadow:Object.prototype.hasOwnProperty.call(m,e.sombra)?m[e.sombra]:e.sombra,cursor:"pointer"}}export{D as E,C as M,g as W,$ as a,x as b,A as c,h as d,f as e,T as f,I as g,_ as h,L as i,j,y as k,v as l,O as m,m as n,u as o,p,B as q,M as r,G as s,N as w};
