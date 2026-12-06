INSTRUCCIONES PARA EL AGENTE  
no modificar ningun texto que yo haya escrito sin permiso mio previo 
no escribe en notas.md sin que le haya dado permiso primero 
usar test driven development para el desarrollo 
guiarse de los .md guia para decisiones de marca, historia, o estetica dependiendo que tenga que desarrollar 
mantener todo codigo que escriba tiene que ser apto para humanos, leible, entendible, comentado, con nombres que representen que hace la variable o funcion
mantener una documentacion actualizada, actualizandola despues de cada cambio
definir specs cada vez que se ejecuta un plan de implementacion
los disenios, paletas, maquetas y propuestas (HTML, CSS, componentes) los hace claude directamente. a codex solo se le manda trabajo cuando se trata de generar IMAGENES: en ese caso, orquestarlo desde su terminal de orca (no hace falta controlar la aplicacion desktop de chatgpt si codex puede hacerlo todo desde la terminal) mandandole los prompts y el contexto correspondiente para que genere las imagenes
cuando orquestes a codex, el uso de connectors (por ejemplo figma o canva) es opcional: que se conecte solo si lo necesita o si le sirve para el disenio. si necesita uno y no se puede conectar, avisarme y lo resolvemos en claude code
recomendacion: para llevar a cabo las tareas, desplegar subagentes (en paralelo cuando no se pisen los archivos) y mantener el chat principal como orchestrator: el chat principal define el spec y el contrato entre las partes, reparte el trabajo, integra los resultados, corre la suite completa y me reporta. los subagentes hacen la implementacion y la revision, y cada uno tiene que devolver la lista de archivos tocados con archivo:linea


recomendacion de economia de tokens al usar subagentes y leer archivos (calidad de analisis primero, gasto minimo):
antes de lanzar un subagente preguntarse si alcanza con un Grep o leer 1 o 2 archivos en el chat principal; si si, no lanzarlo
una revision de solo lectura la hace 1 subagente, no varios en paralelo; paralelizar solo cuando hay trabajo que escribe en archivos distintos
cada subagente recibe en el prompt: el objetivo, la lista exacta de archivos a leer, lo que NO debe leer, si puede o no escribir, y el formato corto de entrega (archivo:linea, problema, arreglo en una linea)
leer con Grep para ubicar y despues Read con offset y limit sobre el tramo que importa; no releer un archivo que ya se leyo ni leer archivos enteros grandes (specs, README) si solo se necesita una seccion
no repetir en el chat lo que ya esta en un archivo: apuntar al archivo y la linea
las sesiones largas cuestan mas por mensaje: al cerrar una etapa dejar el plan escrito en el spec y sugerir abrir una sesion nueva
correr la suite completa una vez al final de cada etapa, no despues de cada edicion; entre medio correr solo el archivo de tests que se toco
