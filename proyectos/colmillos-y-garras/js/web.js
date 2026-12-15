(function(){
  /* Visor de fotos del blog */
  var visor=document.getElementById('visor'), vimg=document.getElementById('visor-img'), last=null;
  function cerrar(){visor.hidden=true;vimg.removeAttribute('src');if(last)last.focus();}
  /* Delegado: las entradas del blog se pintan después, desde la base de datos */
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-zoom]'); if(!b)return;
    last=b;vimg.src=b.getAttribute('data-zoom');vimg.alt=b.querySelector('img').alt;visor.hidden=false;document.getElementById('visor-x').focus();
  });
  visor.addEventListener('click',cerrar);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!visor.hidden)cerrar();});

  /* Antes y después */
  var box=document.getElementById('compare'), r=document.getElementById('ba-range');
  function set(){box.style.setProperty('--pos', r.value+'%');}
  r.addEventListener('input',set); set();

  /* Cabecera compacta + menú desplegable */
  var head=document.getElementById('cabecera'), btn=document.getElementById('menu-btn'), menu=document.getElementById('menu');
  function openMenu(v){menu.hidden=!v;btn.setAttribute('aria-expanded',v?'true':'false');}
  btn.addEventListener('click',function(e){e.stopPropagation();openMenu(menu.hidden);});
  menu.addEventListener('click',function(e){if(e.target.closest('a'))openMenu(false);});
  document.addEventListener('click',function(e){if(!menu.hidden&&!menu.contains(e.target))openMenu(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!menu.hidden){openMenu(false);btn.focus();}});
  var wide=window.matchMedia('(min-width:821px)');
  function onScroll(){
    var c=window.scrollY>80;
    head.classList.toggle('compact',c);
    if(!c&&wide.matches&&!menu.hidden)openMenu(false);
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  /* Copiar teléfono */
  document.querySelectorAll('[data-copy]').forEach(function(b){
    var label=b.innerHTML;
    b.addEventListener('click',function(){
      var t=b.getAttribute('data-copy');
      function done(){b.classList.add('ok');b.textContent='Copiado';setTimeout(function(){b.classList.remove('ok');b.innerHTML=label;},1600);}
      function fallback(){
        var n=b.parentNode.querySelector('.num'), s=window.getSelection(), rg=document.createRange();
        rg.selectNodeContents(n); s.removeAllRanges(); s.addRange(rg);
        b.textContent='Seleccionado'; setTimeout(function(){b.innerHTML=label;},1600);
      }
      try{ navigator.clipboard.writeText(t).then(done,fallback); }catch(e){ fallback(); }
    });
  });
})();
