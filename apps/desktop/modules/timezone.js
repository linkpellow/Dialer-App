// Timezone utilities module
const stateTimezones = {
  'AL': 'America/Chicago', 'AK': 'America/Anchorage', 'AZ': 'America/Phoenix', 'AR': 'America/Chicago',
  'CA': 'America/Los_Angeles', 'CO': 'America/Denver', 'CT': 'America/New_York', 'DE': 'America/New_York',
  'FL': 'America/New_York', 'GA': 'America/New_York', 'HI': 'Pacific/Honolulu', 'ID': 'America/Boise',
  'IL': 'America/Chicago', 'IN': 'America/Indiana/Indianapolis', 'IA': 'America/Chicago',
  'KS': 'America/Chicago', 'KY': 'America/New_York', 'LA': 'America/Chicago', 'ME': 'America/New_York',
  'MD': 'America/New_York', 'MA': 'America/New_York', 'MI': 'America/New_York', 'MN': 'America/Chicago',
  'MS': 'America/Chicago', 'MO': 'America/Chicago', 'MT': 'America/Denver', 'NE': 'America/Chicago',
  'NV': 'America/Los_Angeles', 'NH': 'America/New_York', 'NJ': 'America/New_York', 'NM': 'America/Denver',
  'NY': 'America/New_York', 'NC': 'America/New_York', 'ND': 'America/Chicago', 'OH': 'America/New_York',
  'OK': 'America/Chicago', 'OR': 'America/Los_Angeles', 'PA': 'America/New_York', 'RI': 'America/New_York',
  'SC': 'America/New_York', 'SD': 'America/Chicago', 'TN': 'America/Chicago', 'TX': 'America/Chicago',
  'UT': 'America/Denver', 'VT': 'America/New_York', 'VA': 'America/New_York', 'WA': 'America/Los_Angeles',
  'WV': 'America/New_York', 'WI': 'America/Chicago', 'WY': 'America/Denver'
};

export function getTimezoneFromAreaCode(phone) {
  const areaCode = phone.replace(/\D/g, '').substring(0, 3);
  const eastCoastCodes = ['201', '202', '203', '205', '207', '212', '215', '301', '302', '305', '401', '404', '407', '410', '412', '413', '414', '415', '416', '418', '419', '423', '434', '440', '443', '450', '484', '501', '502', '504', '505', '508', '513', '514', '515', '516', '517', '518', '519', '520', '540', '541', '551', '561', '570', '571', '573', '574', '580', '585', '586', '601', '603', '605', '606', '607', '609', '610', '612', '614', '615', '616', '617', '618', '619', '620', '623', '626', '630', '631', '636', '641', '646', '650', '651', '660', '661', '662', '678', '682', '701', '702', '703', '704', '706', '707', '708', '713', '714', '715', '716', '717', '718', '719', '720', '724', '727', '732', '734', '740', '754', '757', '760', '763', '765', '770', '773', '774', '775', '781', '785', '786'];
  const centralCodes = ['205', '217', '219', '225', '228', '251', '256', '270', '281', '309', '312', '314', '318', '337', '346', '361', '409', '417', '423', '430', '432', '469', '479', '501', '504', '505', '512', '515', '517', '520', '540', '541', '551', '561', '570', '571', '573', '574', '580', '585', '586', '601', '603', '605', '606', '607', '609', '610', '612', '614', '615', '616', '617', '618', '619', '620', '623', '626', '630', '631', '636', '641', '646', '650', '651', '660', '661', '662', '678', '682'];
  
  if (eastCoastCodes.includes(areaCode)) return 'America/New_York';
  if (centralCodes.includes(areaCode)) return 'America/Chicago';
  return 'America/Los_Angeles';
}

export function getTimezoneAbbreviation(timezone) {
  const abbreviations = {
    'America/New_York': 'EST',
    'America/Chicago': 'CST',
    'America/Denver': 'MST',
    'America/Los_Angeles': 'PST',
    'America/Anchorage': 'AKST',
    'Pacific/Honolulu': 'HST',
    'America/Indiana/Indianapolis': 'EST',
    'America/Boise': 'MST'
  };
  
  return abbreviations[timezone] || 'UTC';
}

export function getLeadLocalTime(lead) {
  let timezone = 'UTC';
  
  if (lead.timezone) {
    timezone = lead.timezone;
  } else if (lead.state) {
    timezone = stateTimezones[lead.state] || 'America/New_York';
  } else if (lead.phone) {
    timezone = getTimezoneFromAreaCode(lead.phone);
  }
  
  try {
    const timeString = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone
    });
    
    const timezoneAbbr = getTimezoneAbbreviation(timezone);
    return `${timeString} ${timezoneAbbr}`;
  } catch (error) {
    console.error('Error getting lead time:', error);
    const timeString = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    return `${timeString} UTC`;
  }
}