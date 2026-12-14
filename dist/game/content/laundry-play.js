import {laundryPoints,laundryPortals,laundryViews} from '../data/laundry-layout.js';

const views={
  inside:['从门口看','光从门边斜进来，落在花砖和长柜台上的衣袋上。'],
  shelves:['格柜近景','有些格子叠着几只袋子，旁边几个还空着。'],
  counter:['柜台近景','短边摆着几只软布袋，桌上留着一块空面。'],
};

export function createLaundryPlay({say,source,toast,refreshMarkers}){
  let checkedTag=false,collected=false;

  function showView(key='inside'){
    const [title,copy]=views[key];
    say(title,copy,[
      ...Object.entries(views).filter(([view])=>view!==key)
        .map(([view,[label]])=>[label,()=>showView(view)]),
      ['回到洗衣房',()=>{}],
    ],source,laundryViews[key]);
  }

  function checkTag(){
    say('登记台','便签上只写了几行。你顺着班级和姓名往下找，找到自己的记录。',[
      ['记下蓝签、两件',()=>{checkedTag=true;toast('记好了。去格柜找蓝签的袋子。')}],
      ['看看柜台',()=>showView('counter')],
    ],source);
  }

  function checkShelf(){
    if(collected){
      say('格柜','你已经核对过自己的蓝签衣袋。格号贴沿着柜子的每一层排开。',[
        ['看看格柜',()=>showView('shelves')],['继续走走',()=>{}],
      ],source);
      return;
    }
    if(!checkedTag){
      say('格柜','眼前有好几个相似的衣袋。靠出口的登记台上还留着取衣便签。',[
        ['去核对便签',()=>{}],['看看格柜',()=>showView('shelves')],
      ],source);
      return;
    }
    say('找到自己的衣袋','你把袋口的标签翻过来。哪一只和便签对得上？',[
      ['蓝签，两件',()=>{collected=true;refreshMarkers();toast('蓝签和件数都对上了。')}],
      ['灰签，三件',()=>toast('对不上。再想想柜台上的便签。')],
      ['先放回去',()=>{}],
    ],source);
  }

  function markers(exit){
    const at=([x,y],label,fn)=>({x,y,label,fn});
    return [
      ...laundryPortals.map(portal=>at(portal.exit,portal.label,()=>exit(portal))),
      at(laundryPoints.counter,'登记台 · 核对便签',checkTag),
      at(laundryPoints.longCounter,'长柜台 · 看看衣袋',()=>showView('inside')),
      at(laundryPoints.shelf,collected?'格柜 · 已核对':'格柜 · 找衣袋',checkShelf),
      at(laundryPoints.table,'工作台 · 看看衣袋',()=>showView('counter')),
    ];
  }

  return {markers,showView};
}
