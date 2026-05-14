const APP_TIME_ZONE = process.env.APP_TIME_ZONE || 'Asia/Karachi';

const getAttendanceDateKey = (date) => {
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: APP_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });

    return formatter.format(date);
};

const getTimeZoneOffset = (date, timeZone = APP_TIME_ZONE) => {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const asUtc = Date.UTC(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day),
        Number(values.hour),
        Number(values.minute),
        Number(values.second)
    );

    return asUtc - date.getTime();
};

const zonedDateToUtc = (year, month, day, timeZone = APP_TIME_ZONE) => {
    const utcGuess = new Date(Date.UTC(year, month - 1, day));
    const offset = getTimeZoneOffset(utcGuess, timeZone);

    return new Date(utcGuess.getTime() - offset);
};

const getDateRangeFromKey = (dateKey) => {
    const [year, month, day] = dateKey.split('-').map(Number);
    const startOfDay = zonedDateToUtc(year, month, day);
    const endOfDay = zonedDateToUtc(year, month, day + 1);

    return { startOfDay, endOfDay };
};

module.exports = {
    APP_TIME_ZONE,
    getAttendanceDateKey,
    getDateRangeFromKey
};
