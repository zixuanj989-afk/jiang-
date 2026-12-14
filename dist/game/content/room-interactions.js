import {dormPoints} from '../data/dorm-layout.js';
import {artroomPoints} from '../data/artroom-layout.js';
import {classroomPoints} from '../data/classroom-layout.js';

export function createRoomInteractions({state,openAreas,addedSource,originalSource,sceneAsset,say,tone,toast,exitRoom,sleep,refreshMarkers}){
  const object=(x,y,label,fn)=>({x,y,label,fn});

  function dormTalk(){
    say('查寝后的宿舍','聊今天上课的老师，聊明天吃什么，祈求舍友顺便带饭。游戏的新皮肤、球员的转会费，还有那些让人心跳加速的小事。',[
      ['听着听着，笑了',()=>{}],
      ...(state.phase===5&&state.checked?[['躺下睡觉',sleep]]:[])
    ]);
  }

  function bed(){
    if(state.phase!==5){
      say('枕头下面','昨夜打着灯读的小说还压在这里。床上不能留多余的东西，出门前再检查一下。',[
        ['收好小说',()=>tone(220)],
        ['把被子叠好',()=>toast('把被角又调整了一次。')]
      ]);
      return;
    }
    if(!state.washed){
      say('先洗漱吧','把书包放下，去洗漱。今天的作业终于可以先放一放。',[
        ['去洗漱',()=>{
          state.washed=true;
          refreshMarkers();
          say('洗漱','洗完脸，回到床边。宿舍里的说话声还没有停。',[['回到宿舍',()=>{}]],addedSource);
        }],
        ['再待一会儿',()=>{}]
      ],addedSource);
      return;
    }
    if(!state.checked){
      say('宿管还没有查完寝','有人已经把小灯压低，有人把话说到一半。',[
        ['等查寝结束',()=>{
          state.checked=true;
          refreshMarkers();
          say('23:00 · 查寝后','有人挑灯，有人闲聊，有人边挑灯边闲聊。',[
            ['听听大家说什么',dormTalk],
            ['躺下，闭上眼睛',sleep]
          ]);
        }],
        ['再走走',()=>{}]
      ],addedSource);
      return;
    }
    say('躺下以后','好痛的梦，是刷题、失眠、焦虑。好甜的梦，是打球、偷吃、朋友和那些笑容。',[
      ['慢慢闭上眼睛',sleep],
      ['还不想睡',()=>{}]
    ]);
  }

  function roomConfig(){
    const phase=state.phase;
    const buildingName=state.building[1];
    if(openAreas[state.room]){
      return [
        ...openAreas[state.room].map(([x,y,title,copy])=>object(x,y,title,()=>say(title,copy,[['再待一会儿',()=>{}]],addedSource))),
        object(50,92,'返回校园',exitRoom)
      ];
    }
    if(state.room==='dorm'){
      const at=(name,label,fn)=>object(...dormPoints[name],label,fn);
      return [
        at('bed','床铺',bed),
        at('locker','铁皮柜',()=>say('铁皮柜','带上昨夜拿回来开夜车的作业，再给柜子上锁。',[['锁好柜门',()=>{tone(310,.11,.12);toast('咔哒。钥匙放进了口袋。')}]])),
        at('wash','洗漱',()=>{state.washed=true;refreshMarkers();say('洗漱','在混沌中洗漱，又在看表时猛然清醒。',[['擦干脸',()=>{}]])}),
        at('roommate','舍友',dormTalk),
        at('window','窗户',()=>say('再看一眼','窗户、风扇、灯、阳台门。都关好了，不然又要出现在楼下的扣分榜。',[['记得检查',()=>{}]])),
        at('exit',phase===5?'走出宿舍':'带上书包，出门',exitRoom)
      ];
    }
    if(state.room==='artroom'){
      const at=(name,label,fn)=>object(...artroomPoints[name],label,fn);
      const inspect=(title,copy)=>()=>say(title,copy,[['继续参观',()=>{}]]);
      return [
        at('easel','蓝色画架',inspect('蓝色画架','画板夹在蓝色三脚架上，水桶和分格盒放在脚边。')),
        at('studies','墙上习作',inspect('墙上习作','挂画墙上贴着几排素描，纸边有些起翘。')),
        at('sink','洗笔水槽',inspect('洗笔水槽','靠窗的水槽上并排装着三个龙头。')),
        at('bust','石膏像',inspect('石膏像','白布台上的石膏像微微侧着脸，旁边立着写生灯。')),
        at('exit','下楼回校园',exitRoom)
      ];
    }
    if(state.room==='canteen'){
      const meal=state.visits.canteen===1?'早餐':state.visits.canteen===2?'午饭':'晚饭';
      return [
        object(27,30,'一号窗口',()=>say(`${meal} · ${buildingName}`,state.visits.canteen===1?(buildingName.includes('第二')?'二饭一的竹节面，偶尔还有馄饨和蛋挞。':buildingName.includes('第三')?'三饭三的鸡蛋汉堡和煎饺，是舍友心心念念的。':'一饭的油条配豆浆，再来个小糕点或者菜肉包。'):'你穿过人流，终于排到了窗口。托盘碰在一起，叮当作响。',[['接过'+meal,()=>{tone(440,.08,.05);toast('先好好吃饭。')}]],state.visits.canteen===1?originalSource:addedSource)),
        object(50,30,'排队的人',()=>say('早吃，还是晚吃','有人下课就抢占先机，也有人留在教室里写一会儿作业，精打细算着吃饭和回宿舍的时间。',[['等一等',()=>{}]])),
        object(70,30,'窗口热气',()=>say('饭点','雾气从窗口漫出来。你把托盘往前推了一点。',[['谢谢阿姨',()=>{}]],addedSource)),
        object(20,62,'空座位',()=>say('在这里坐下','你把包放在腿边，暂时不想下一节是什么课。',[['慢慢吃完',()=>toast('窗外的树叶动了一下。')]],addedSource)),
        object(79,62,'朋友的座位',()=>say('明天吃什么','吃着这一顿，已经开始商量下一顿。',[['点点头',()=>{}]],addedSource)),
        object(50,93,'收好餐盘，走出饭堂',exitRoom)
      ];
    }
    const at=(name,label,fn)=>object(...classroomPoints[name],label,fn);
    return [
      at('desk','课桌',()=>say(phase===5?'晚修':'课桌前',phase===5?'数学小测写错了一半。你翻了翻《花火》和《看天下》，又把视线挪回作业。':phase===3?'下午第一节课。踩点的人堵在状元桥，所幸这次没有被主任拍下来。':'打包早餐的余香里，早读背着《梦游天姥吟留别》。接着是数学连堂，李白飞走了，你也飞走了。',[
        ['低头看看桌面',()=>say('还差最后几题','数学小本还摊在手边。',[['再写两笔',()=>tone(260,.12,.03)]],originalSource,sceneAsset('desk'))],
        ['继续看看',()=>{}]
      ])),
      at('water','水杯',()=>say('喝口水','你拧开桌角的水杯喝了一口，把杯盖拧好，接着写作业。',[['放回桌角',()=>tone(700,.3,.025)]])),
      at('display',phase===5?'20:20 · 大课间':'一体机',()=>say(phase===5?'晚修大课间':'大课间',phase===5?'电教员打开《今日说法》，再投入的同学也抬头看两眼。老师经过时，画面很快切成了《新闻联播》。':'串串班，找邻座闲聊，猜猜还没布置的作业，或者播起一体机里的网易云音乐。',[['看一会儿',()=>{}]])),
      at('leader','课代表',()=>say(phase===5?'交完，才算下晚修':'作业',phase===5?'按照语数英和小三科的顺序排下来，把作业交到课代表手中。':'第五节课的最后五分钟，有人已开始清点作业，准备一响铃就走。',phase===5?[
        ['交好作业，下晚修',exitRoom],
        ['再写一点点',()=>say('还差一点点','教室强制熄灯后，你借着外面的光再动两笔。',[['收拾书包',exitRoom]])]
      ]:[['整理好作业',()=>{}]])),
      at('neighbor','邻座',()=>say('课间','有一搭没一搭地聊着。今天谁出去吃了顿好的，也带回来分给大家。',[['并肩坐一会儿',()=>{}]])),
      at('exit',phase===5?'收好书包，走出教学楼':'走出教学楼',exitRoom)
    ];
  }

  return {roomConfig};
}
