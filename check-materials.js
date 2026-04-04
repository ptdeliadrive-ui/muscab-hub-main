const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://wagprotlrqkoevphymnq.supabase.co', 'sb_publishable_ZRlFTUbT76oGSihtPzzXMg_zDt_srGA');

async function checkMaterials() {
  try {
    const { data, error } = await supabase
      .from('materials')
      .select('id, title, file_data, size')
      .limit(10);

    if (error) {
      console.error('Error:', error);
      return;
    }

    console.log('Sample materials data:');
    data.forEach((item, index) => {
      const hasFileData = item.file_data ? 'YES' : 'NO';
      const fileDataSize = item.file_data ? (item.file_data.length / 1024).toFixed(1) + 'KB' : 'N/A';
      console.log(`${index + 1}. ${item.title} - file_data: ${hasFileData} (${fileDataSize}) - size: ${item.size}`);
    });

    const withFileData = data.filter(item => item.file_data).length;
    console.log(`\nFrom first 10 records: ${withFileData} have file_data stored as base64`);
  } catch (err) {
    console.error('Exception:', err);
  }
}

checkMaterials();