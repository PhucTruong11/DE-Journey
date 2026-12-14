// Ordered by the curriculum, independently from the position of tools in the execution graph.
export const chapters = [
  ['Câu hỏi kinh doanh & hợp đồng dữ liệu', 'Chốt người quyết định, grain, mẫu số và thời điểm.', 'question grain domain flow'],
  ['Python, API & ingestion', 'Từ trang đầu tiên đến một batch có thể phát lại.', 'python api formats raw incremental'],
  ['SQL, làm sạch & modeling', 'Chọn khóa, kiểm số dòng sau JOIN và tính đúng metric.', 'sql clean modeling duckdb'],
  ['dbt & kiểm định', 'Đi từ source và ref đến candidate được đối soát.', 'dbt publish'],
  ['Airflow & điều phối', 'Chọn kỳ chạy, điều kiện sẵn sàng và cách phục hồi.', 'airflow'],
  ['Spark & PySpark', 'Đọc execution plan và nhận biết khi nào phải phân tán.', 'spark'],
  ['Kiến trúc & phục vụ dữ liệu', 'Chốt quyền truy cập, chi phí, SLO và phiên bản BI.', 'architecture looker'],
  ['Lakehouse & truy vấn phân tán', 'Chọn storage, catalog, engine và ranh giới commit.', 'lakehouse iceberg lakekeeper trino databricks'],
  ['Warehouse & OLAP', 'So sánh cách nạp, tổ chức dữ liệu và lượng đọc.', 'bigquery redshift clickhouse'],
  ['Streaming, CDC & ML', 'Theo dõi phiên bản, sự kiện muộn và feature tại thời điểm dự đoán.', 'kafka cdc flink feast'],
  ['Chất lượng & lineage', 'Truy nguồn lỗi và tìm báo cáo bị ảnh hưởng.', 'gx lineage'],
  ['Triển khai & vận hành', 'Phát hành có kiểm soát và tìm nguyên nhân khi dữ liệu trễ.', 'runtime cicd observe'],
].map(([title,goal,ids],index)=>({title,goal,ids:ids.split(' '),index,branch:index>6}));

export function curriculum(data) {
  const chaptersWithTopics=chapters.map(chapter=>({...chapter, topics:chapter.ids.map(id=>{
    const topic=data.topics.find(t=>t.id===id);
    const docs=data.documents.filter(d=>d.topicId===id);
    const rank=d=>topic.paths.findIndex(path=>d.id===path||d.id.startsWith(path+'/'));
    docs.sort((a,b)=>rank(a)-rank(b)||Number(b.id.endsWith('/README.md'))-Number(a.id.endsWith('/README.md'))||a.id.localeCompare(b.id));
    return {...topic,docs};
  })}));
  return chaptersWithTopics.map(ch=>({...ch,docs:ch.topics.flatMap(t=>t.docs)}));
}

export const domains = {
  retail:{
    label:'Bán lẻ',question:'Sau hoàn tiền, doanh thu thuần còn bao nhiêu?',
    owner:'Trưởng kênh bán hàng',grain:'Shop × ngày đặt đơn × kênh',
    source:'Đơn O1 trên web có hai dòng 100.000 và 50.000 ₫. O2 trên app có một dòng 80.000 ₫. Ngày 27 nhận hoàn tiền R1 cho ngày 20.',
    extract:'Giữ cả hai lần nhận R1. Gắn mã lô, thời gian nhận và phiên bản gốc để nhận diện lần gửi lại.',
    model:'Gộp R1 theo mã và phiên bản. Trừ 20.000 ₫ đúng một lần, rồi tính lại toàn bộ đơn O1 và nhóm ngày 20.',
    decision:'Web giảm do điều chỉnh hoàn tiền. Chưa thể kết luận quảng cáo kém hiệu quả.',
    fix:'Lấy lại L2 và tính lại cả O1 trước khi phát hành.'
  },
  saas:{
    label:'Thuê bao SaaS',question:'Bao nhiêu tài khoản đầu tháng vẫn còn trả phí?',
    owner:'Nhóm giữ chân khách hàng',grain:'Tài khoản × mốc chụp',
    source:'Đầu kỳ có A, B, C. A dùng hai gói. Cuối kỳ dự kiến ba tài khoản trả phí, trong đó D là khách mới.',
    extract:'Lấy hai snapshot tại 00:00 ngày 01/11 và 01/12 theo giờ Việt Nam. Kiểm tra tổng nguồn riêng từng mốc.',
    model:'Quy về một dòng cho mỗi tài khoản ở từng mốc. Giao hai tập tài khoản để loại khách mới khỏi tử số.',
    decision:'B đã rời nhóm trả phí. Khách mới D làm tổng số tài khoản trông như không đổi.',
    fix:'Khôi phục bản ghi C ở snapshot cuối kỳ. Không gắn nhãn rời bỏ khi nguồn chưa đủ.'
  },
  delivery:{
    label:'Giao vận',question:'Tỷ lệ giao đúng hẹn trên tuyến hôm nay là bao nhiêu?',
    owner:'Trưởng ca điều phối',grain:'Tuyến × ngày hẹn',
    source:'Ba kiện hẹn 17:00. P1 giao lúc 16:55, P2 lúc 17:10. P3 chưa có xác nhận giao hàng.',
    extract:'Chốt danh sách kiện đến hạn và manifest của hai phân vùng quét đến 00:00 hôm sau. Giữ riêng giờ giao và giờ nhận sự kiện.',
    model:'Nối trái tất cả kiện đến hạn với lần giao thành công đầu tiên. P3 vẫn thuộc mẫu số dù chưa khớp lần quét nào.',
    decision:'Có một kiện trễ và một kiện chưa giao. Kiểm tra thời gian chờ tại kho trước khi điều thêm xe.',
    fix:'Đọc lại phân vùng quét còn thiếu và tính lại cả tuyến trước khi kết luận.'
  }
};

// Deliberately small fixtures. Source controls are independent of the rows delivered.
export function evidence(domain, missing) {
  if(domain==='retail'){
    const lines=missing?[100000,80000]:[100000,50000,80000];
    const refunds=new Map([['R1:v1',20000],['R1:v1',20000]]);
    const gross=lines.reduce((a,b)=>a+b,0);
    const net=gross-[...refunds.values()].reduce((a,b)=>a+b,0);
    return {input:lines.length+' dòng · 2 lần nhận R1',output:net.toLocaleString('vi-VN')+' ₫',
      check:'Có '+lines.length+'/3 dòng hàng. Tổng trước hoàn '+gross.toLocaleString('vi-VN')+' ₫, nguồn xác nhận 230.000 ₫.',
      ok:lines.length===3&&gross===230000&&net===210000};
  }
  const percent=(n,d)=>(100*n/d).toFixed(1).replace('.',',')+'%';
  if(domain==='saas'){
    const start=new Set(['A','A','B','C']),end=new Set(missing?['A','D']:['A','C','D']);
    const kept=[...start].filter(id=>end.has(id)).length;
    return {input:'Cuối kỳ · '+[...end].join(', '),output:percent(kept,start.size),
      check:'Có '+end.size+'/3 tài khoản cuối kỳ theo nguồn. Giao hai tập có '+kept+' tài khoản.',
      ok:end.size===3&&kept===2};
  }
  const parcels=['P1','P2','P3'],parts=missing?[{}]:[{}, {P1:'16:55',P2:'17:10'}];
  const scans=Object.assign({},...parts),onTime=parcels.filter(p=>scans[p]<='17:00').length;
  return {input:'3 kiện · '+parts.length+' phân vùng',output:percent(onTime,parcels.length),
    check:'Đã nhận '+parts.length+'/2 phân vùng quét. Có '+onTime+' trong 3 kiện ghi nhận giao đúng hạn.',
    ok:parts.length===2&&onTime===1};
}

export function simulation(domain,process,missing) {
  const d=domains[domain],v=evidence(domain,missing),elt=process==='elt';
  const load=elt?['load','Lưu raw','Parquet', 'duckdb','Lưu bản gốc được phép giữ và danh sách file theo lô. Dùng DuckDB để kiểm tra trên máy hoặc nạp Parquet vào warehouse trước khi biến đổi.',v.input]:
    ['target','Nạp đích','PostgreSQL','sql','Ghi kết quả đã xử lý vào bảng ứng viên riêng. Gắn mã batch để retry không nhân đôi kết quả.',v.output];
  const transform=[elt?'model':'transform','Biến đổi',elt?'SQL · dbt':'Python',elt?'dbt':'clean',(elt?'Làm sạch và tính trong kho. ':'Làm sạch và tính trước khi nạp đích. ')+d.model,v.output];
  const steps=[
    ['source','Nguồn',domain==='delivery'?'Scan log':domain==='retail'?'API · CSV':'Billing API','domain',d.source,d.grain],
    ['extract','Thu thập','Python','python',d.extract,v.input],
    ...(elt?[load,transform]:[transform,load]),
    ['publish','Kiểm định',elt?'dbt · SQL':'SQL','publish',v.check+' '+(v.ok?'Đủ điều kiện đổi phiên bản phục vụ.':d.fix),v.ok?'Đạt đối soát':'Chặn phát hành'],
    ['serve','Phục vụ','Looker','looker',v.ok?d.decision:'Giữ báo cáo phiên bản trước và ghi rõ độ cũ. '+d.fix,v.ok?v.output:'Giữ bản trước']
  ];
  const source={retail:'Đơn hàng và hoàn tiền',saas:'Thuê bao trả phí',delivery:'Kiện hàng và lượt quét'}[domain];
  const artifact={
    source:[source,'Phạm vi và khóa dữ liệu'],
    extract:[source,'Lô dữ liệu có mã định danh'],
    load:['Lô đã thu thập','Raw Parquet và manifest'],
    model:['Raw Parquet','Bảng chỉ số trong kho'],
    transform:['Lô đã thu thập','Dữ liệu đã chuẩn hóa'],
    target:['Dữ liệu đã chuẩn hóa','Bảng ứng viên trong kho'],
    publish:['Bảng ứng viên và tổng nguồn',v.ok?'Phiên bản đã duyệt':'Biên bản sai lệch'],
    serve:[v.ok?'Phiên bản đã duyệt':'Phiên bản trước','Dashboard cho '+d.owner.toLowerCase()]
  };
  return steps.map(([id,name,tech,topic,detail,result],i)=>({id,name,tech,topic,detail,result,
    input:artifact[id][0],output:artifact[id][1],
    held:!v.ok&&i>=4,caption:i===0?'Grain đầu ra':i===1||id==='load'?'Đã nhận':i===4?'Quyết định':i===5?'Báo cáo':'Ứng viên'}));
}
