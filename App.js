import { StatusBar } from 'expo-status-bar'
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  Dimensions,
  Animated,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Alert,
  Platform
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { FontAwesome5 } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Location from 'expo-location'
import { LineChart } from 'react-native-chart-kit'
import * as Haptics from 'expo-haptics'

const { height, width } = Dimensions.get('window')

const cities = [
  { name: 'Istanbul', lat: 41.0082, lon: 28.9784, country: 'TR' },
  { name: 'Ankara', lat: 39.9334, lon: 32.8597, country: 'TR' },
  { name: 'Izmir', lat: 38.4237, lon: 27.1428, country: 'TR' },
  { name: 'Bursa', lat: 40.195, lon: 29.06, country: 'TR' },
  { name: 'Antalya', lat: 36.8969, lon: 30.7133, country: 'TR' },
  { name: 'Bingol', lat: 38.8854, lon: 40.498, country: 'TR' },
  { name: 'Tunceli', lat: 39.10617, lon: 39.548259, country: 'TR' },
  { name: 'Adana', lat: 37.0, lon: 35.3213, country: 'TR' },
  { name: 'Sanliurfa', lat: 37.158333, lon: 38.791668, country: 'TR' },
  { name: 'Cankiri', lat: 40.53690730, lon: 33.58838930, country: 'TR' },
  { name: 'Trabzon', lat: 41.0015, lon: 39.7178, country: 'TR' },
  { name: 'Konya', lat: 37.8667, lon: 32.4833, country: 'TR' },
  { name: 'Gaziantep', lat: 37.0662, lon: 37.3833, country: 'TR' },
  { name: 'Eskisehir', lat: 39.7767, lon: 30.5206, country: 'TR' },
  { name: 'Kayseri', lat: 38.7205, lon: 35.4826, country: 'TR' }
]

const weatherDescriptions = {
  0: 'Acik Gokyuzu',
  1: 'Hafif Bulutlu',
  2: 'Parcali Bulutlu',
  3: 'Kapali',
  45: 'Sisli',
  48: 'Dondurucu Sis',
  51: 'Hafif Cisenti',
  53: 'Orta Cisenti',
  55: 'Yogun Cisenti',
  61: 'Hafif Yagmur',
  63: 'Yagmur',
  65: 'Siddetli Yagmur',
  71: 'Hafif Kar',
  73: 'Kar',
  75: 'Yogun Kar',
  77: 'Kar Taneleri',
  80: 'Saganak Yagmur',
  81: 'Siddetli Saganak',
  82: 'Cok Siddetli Saganak',
  95: 'Gok Gurultulu Firtina',
  96: 'Firtina ve Dolu',
  99: 'Siddetli Firtina'
}

const iconByCode = code => {
  if (code === 0) return 'sun'
  if ([1, 2].includes(code)) return 'cloud-sun'
  if (code === 3) return 'cloud'
  if ([45, 48].includes(code)) return 'smog'
  if ([51, 53, 55, 61, 63, 65].includes(code)) return 'cloud-rain'
  if ([71, 73, 75, 77].includes(code)) return 'snowflake'
  if ([80, 81, 82].includes(code)) return 'cloud-showers-heavy'
  if ([95, 96, 99].includes(code)) return 'bolt'
  return 'cloud'
}

const getDayName = date =>
  new Date(date).toLocaleDateString('tr-TR', { weekday: 'long' })

const getFullDate = date =>
  new Date(date).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

const calculateComfortScore = (temp, wind, humidity, pressure = 1013) => {
  let score = 100

  if (temp < -10) score -= 50
  else if (temp < -5) score -= 40
  else if (temp < 0) score -= 30
  else if (temp < 5) score -= 25
  else if (temp < 10) score -= 15
  else if (temp > 35 && temp <= 40) score -= 30
  else if (temp > 40) score -= 45
  else if (temp > 30 && temp <= 35) score -= 20

  if (wind > 40) score -= 30
  else if (wind > 30) score -= 20
  else if (wind > 20) score -= 15
  else if (wind > 15) score -= 10

  if (humidity > 90) score -= 25
  else if (humidity > 85) score -= 20
  else if (humidity > 70) score -= 10
  else if (humidity < 20) score -= 15

  if (pressure < 990) score -= 10
  else if (pressure > 1030) score -= 5

  return Math.max(0, Math.min(100, score))
}

const comfortText = score => {
  if (score >= 90) return 'Mukemmel hava kosullari!'
  if (score >= 85) return 'Hava kosullari oldukca ideal'
  if (score >= 70) return 'Genel olarak rahat bir gun'
  if (score >= 55) return 'Kismen rahatsiz edici'
  if (score >= 40) return 'Zorlayici hava kosullari'
  if (score >= 25) return 'Dis mekan icin uygun degil'
  return 'Tehlikeli hava kosullari!'
}

const getAirQualityText = (score) => {
  if (score >= 85) return { text: 'Mukemmel', color: '#4caf50' }
  if (score >= 70) return { text: 'Iyi', color: '#8bc34a' }
  if (score >= 55) return { text: 'Orta', color: '#ffc107' }
  if (score >= 40) return { text: 'Kotu', color: '#ff9800' }
  return { text: 'Cok Kotu', color: '#f44336' }
}

const getUVIndexText = (uv) => {
  if (uv <= 2) return { text: 'Dusuk', color: '#4caf50' }
  if (uv <= 5) return { text: 'Orta', color: '#ffc107' }
  if (uv <= 7) return { text: 'Yuksek', color: '#ff9800' }
  if (uv <= 10) return { text: 'Cok Yuksek', color: '#f44336' }
  return { text: 'Asiri', color: '#9c27b0' }
}

const tempTrendText = diff => {
  if (diff < 4) return 'Sicaklik gun boyunca oldukca stabil kalacak'
  if (diff < 8) return 'Gun icinde hissedilir bir sicaklik degisimi bekleniyor'
  if (diff < 12) return 'Sicaklik gun icinde onemli olcude degisecek'
  return 'Sicaklik gun icinde ciddi dalgalanma gosterecek'
}

const windEffectText = wind => {
  if (wind < 5) return 'Ruzgar yok denecek kadar az'
  if (wind < 10) return 'Hafif esinti, hissedilmeyecek duzeyde'
  if (wind < 20) return 'Hafif ruzgar zaman zaman hissedilebilir'
  if (wind < 30) return 'Ruzgar gun icinde rahatsiz edici olabilir'
  if (wind < 40) return 'Kuvvetli ruzgar, dikkatli olunmali'
  return 'Cok kuvvetli ruzgar, dis mekan aktiviteleri tehlikeli'
}

const humidityEffectText = humidity => {
  if (humidity < 30) return 'Nem orani oldukca dusuk, cildinizi nemlendirin'
  if (humidity < 40) return 'Nem orani dusuk seviyede'
  if (humidity < 60) return 'Nem seviyesi ideal aralikta'
  if (humidity < 70) return 'Nem biraz yuksek, hafif bunaltici olabilir'
  if (humidity < 80) return 'Nem zaman zaman bunaltici olabilir'
  return 'Yuksek nem ciddi rahatsizlik yaratabilir'
}

const getActivitySuggestions = (temp, wind, humidity, code, uvIndex) => {
  const activities = []

  if (temp >= 15 && temp <= 25 && wind < 20 && code === 0) {
    activities.push({ icon: 'running', text: 'Kosu icin mukemmel kosullar', color: '#4caf50' })
    activities.push({ icon: 'bicycle', text: 'Bisiklet turu yapabilirsiniz', color: '#2196f3' })
  }

  if (temp >= 20 && temp <= 30 && wind < 15 && [0, 1, 2].includes(code)) {
    activities.push({ icon: 'futbol', text: 'Futbol oynamak icin ideal', color: '#ff9800' })
    activities.push({ icon: 'volleyball-ball', text: 'Plaj voleybolu keyfi', color: '#ffeb3b' })
  }

  if (temp < 0) {
    activities.push({ icon: 'snowflake', text: 'Kar sporlari icin harika', color: '#03a9f4' })
  } else if (temp < 10) {
    activities.push({ icon: 'coffee', text: 'Sicak icecek keyfi', color: '#795548' })
    activities.push({ icon: 'book', text: 'Ic mekanda okuma zamani', color: '#9c27b0' })
  } else if (temp > 28) {
    activities.push({ icon: 'swimming-pool', text: 'Yuzme icin ideal sicaklik', color: '#00bcd4' })
  }

  if ([51, 53, 55, 61, 63, 65].includes(code)) {
    activities.push({ icon: 'umbrella', text: 'Semsiye almayi unutmayin', color: '#e91e63' })
    activities.push({ icon: 'home', text: 'Ic mekan aktiviteleri onerilir', color: '#607d8b' })
  }

  if ([71, 73, 75, 77].includes(code)) {
    activities.push({ icon: 'skiing', text: 'Kayak yapma firsati', color: '#00bcd4' })
  }

  if (wind > 25) {
    activities.push({ icon: 'wind', text: 'Ruzgar cok kuvvetli, dikkat!', color: '#ff5722' })
  }

  if (uvIndex > 7 && code === 0) {
    activities.push({ icon: 'sun', text: 'Gunes kremi kullanin (SPF 50+)', color: '#ffc107' })
  }

  if ([1, 2].includes(code) && temp >= 10 && temp <= 25) {
    activities.push({ icon: 'camera', text: 'Fotograf cekmek icin ideal', color: '#3f51b5' })
  }

  return activities
}

const getClothingSuggestions = (temp, wind, humidity, code) => {
  const clothes = []

  if (temp < -10) {
    clothes.push({ icon: 'mitten', text: 'Cok kalin mont, eldiven, bere sart', color: '#2196f3' })
    clothes.push({ icon: 'snowflake', text: 'Termal ic camasiri giyin', color: '#03a9f4' })
    clothes.push({ icon: 'socks', text: 'Kalin yunlu coraplar', color: '#607d8b' })
  } else if (temp < 0) {
    clothes.push({ icon: 'mitten', text: 'Kalin mont, eldiven, bere', color: '#2196f3' })
    clothes.push({ icon: 'snowflake', text: 'Termal ic camasiri onerilir', color: '#03a9f4' })
  } else if (temp < 5) {
    clothes.push({ icon: 'cloud', text: 'Kalin kislik mont', color: '#607d8b' })
    clothes.push({ icon: 'mitten', text: 'Atki ve eldiven alin', color: '#9e9e9e' })
  } else if (temp < 10) {
    clothes.push({ icon: 'cloud', text: 'Kalin ceket veya mont', color: '#607d8b' })
    clothes.push({ icon: 'scarf', text: 'Atki onerilir', color: '#795548' })
  } else if (temp < 15) {
    clothes.push({ icon: 'tshirt', text: 'Hirka veya hafif ceket', color: '#8bc34a' })
    clothes.push({ icon: 'wind', text: 'Ruzgarlik yararli olabilir', color: '#4caf50' })
  } else if (temp < 20) {
    clothes.push({ icon: 'tshirt', text: 'Uzun kollu tisort yeterli', color: '#4caf50' })
    clothes.push({ icon: 'cloud-sun', text: 'Istege bagli hafif ust giysi', color: '#8bc34a' })
  } else if (temp < 25) {
    clothes.push({ icon: 'sun', text: 'Tisort veya gomlek rahat', color: '#ffc107' })
    clothes.push({ icon: 'tshirt', text: 'Hafif kiyafetler ideal', color: '#ffeb3b' })
  } else if (temp < 30) {
    clothes.push({ icon: 'sun', text: 'Hafif ve acik renkli giysiler', color: '#ff9800' })
    clothes.push({ icon: 'hat-cowboy', text: 'Sapka kullanimi onerilir', color: '#ff9800' })
    clothes.push({ icon: 'glasses', text: 'Gunes gozlugu', color: '#ffc107' })
  } else {
    clothes.push({ icon: 'sun', text: 'En hafif kiyafetlerinizi tercih edin', color: '#ff5722' })
    clothes.push({ icon: 'hat-cowboy', text: 'Sapka sart!', color: '#f44336' })
    clothes.push({ icon: 'glasses', text: 'Gunes gozlugu ve gunes kremi', color: '#ff9800' })
  }

  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    clothes.push({ icon: 'umbrella', text: 'Su gecirmez ceket veya semsiye', color: '#2196f3' })
    clothes.push({ icon: 'boot', text: 'Su gecirmez ayakkabi', color: '#607d8b' })
  }

  if ([71, 73, 75, 77].includes(code)) {
    clothes.push({ icon: 'boot', text: 'Kar botu sart', color: '#2196f3' })
  }

  if (wind > 20) {
    clothes.push({ icon: 'wind', text: 'Ruzgarlik veya siki dokulu ceket', color: '#03a9f4' })
  }

  if (humidity > 80) {
    clothes.push({ icon: 'tshirt', text: 'Nefes alan kumaslar tercih edin', color: '#4caf50' })
  }

  return clothes
}

const getWeatherGradient = (code, temp, isNight = false) => {
  if (isNight) {
    if ([95, 96, 99].includes(code)) return ['#0f0c29', '#302b63', '#24243e']
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ['#232526', '#414345', '#232526']
    return ['#2c3e50', '#3498db', '#2c3e50']
  }

  if (code === 0 && temp > 35) return ['#ff6b6b', '#ee5a6f', '#f06']
  if (code === 0 && temp > 30) return ['#FF6B6B', '#FF8E53', '#FFB347']
  if (code === 0) return ['#667eea', '#764ba2', '#f093fb']
  if ([1, 2].includes(code)) return ['#4facfe', '#00f2fe', '#43e97b']
  if (code === 3) return ['#667eea', '#434343', '#000000']
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ['#373B44', '#4286f4', '#73C8A9']
  if ([71, 73, 75, 77].includes(code)) return ['#e0c3fc', '#8ec5fc', '#b8e6ff']
  if ([95, 96, 99].includes(code)) return ['#141E30', '#243B55', '#0f0c29']
  if ([45, 48].includes(code)) return ['#bdc3c7', '#2c3e50', '#95a5a6']
  return ['#89f7fe', '#66a6ff', '#667eea']
}

const getSunTimes = (lat, date = new Date()) => {
  const sunrise = new Date(date)
  sunrise.setHours(6, 30, 0)
  const sunset = new Date(date)
  sunset.setHours(18, 45, 0)

  return {
    sunrise: sunrise.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    sunset: sunset.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  }
}

export default function App() {
  const [city, setCity] = useState(cities[0])
  const [menuVisible, setMenuVisible] = useState(false)
  const [favorites, setFavorites] = useState([cities[0].name])
  const [selectedTab, setSelectedTab] = useState('hourly')
  const [settingsVisible, setSettingsVisible] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [locationEnabled, setLocationEnabled] = useState(false)

  const [temp, setTemp] = useState(null)
  const [feels, setFeels] = useState(null)
  const [humidity, setHumidity] = useState(null)
  const [wind, setWind] = useState(null)
  const [weatherCode, setWeatherCode] = useState(0)
  const [pressure, setPressure] = useState(1013)
  const [uvIndex, setUvIndex] = useState(0)
  const [visibility, setVisibility] = useState(10)
  const [precipitation, setPrecipitation] = useState(0)
  const [cloudCover, setCloudCover] = useState(0)

  const [hours, setHours] = useState([])
  const [days, setDays] = useState([])
  const [hourlyDetails, setHourlyDetails] = useState([])

  const [detailDay, setDetailDay] = useState(null)
  const sheetY = useRef(new Animated.Value(height)).current

  const [units, setUnits] = useState({ temp: 'C', wind: 'kmh' })
  const [notifications, setNotifications] = useState(true)
  const [theme, setTheme] = useState('auto')

  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.95)).current

  useEffect(() => {
    loadSettings()
    requestLocation()

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true
      })
    ]).start()
  }, [])

  useEffect(() => {
    if (city) {
      fetchWeather()
    }
  }, [city])

  const loadSettings = async () => {
    try {
      const storedFavorites = await AsyncStorage.getItem('favorites')
      const storedUnits = await AsyncStorage.getItem('units')
      const storedNotifications = await AsyncStorage.getItem('notifications')
      const storedTheme = await AsyncStorage.getItem('theme')

      if (storedFavorites) setFavorites(JSON.parse(storedFavorites))
      if (storedUnits) setUnits(JSON.parse(storedUnits))
      if (storedNotifications) setNotifications(JSON.parse(storedNotifications))
      if (storedTheme) setTheme(storedTheme)
    } catch (error) {
      console.log('Ayarlar yuklenemedi:', error)
    }
  }

  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem('favorites', JSON.stringify(favorites))
      await AsyncStorage.setItem('units', JSON.stringify(units))
      await AsyncStorage.setItem('notifications', JSON.stringify(notifications))
      await AsyncStorage.setItem('theme', theme)
    } catch (error) {
      console.log('Ayarlar kaydedilemedi:', error)
    }
  }

  useEffect(() => {
    saveSettings()
  }, [favorites, units, notifications, theme])

  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status === 'granted') {
        setLocationEnabled(true)
        const location = await Location.getCurrentPositionAsync({})
        const nearestCity = findNearestCity(location.coords.latitude, location.coords.longitude)
        if (nearestCity) {
          setCity(nearestCity)
        }
      }
    } catch (error) {
      console.log('Konum alinamadi:', error)
    }
  }

  const findNearestCity = (lat, lon) => {
    let nearest = cities[0]
    let minDistance = Infinity

    cities.forEach(c => {
      const distance = Math.sqrt(
        Math.pow(c.lat - lat, 2) + Math.pow(c.lon - lon, 2)
      )
      if (distance < minDistance) {
        minDistance = distance
        nearest = c
      }
    })

    return nearest
  }

  const fetchWeather = async () => {
    try {
      setLoading(true)
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weathercode,pressure_msl,cloud_cover,precipitation&hourly=temperature_2m,weathercode,precipitation_probability,wind_speed_10m,relative_humidity_2m,visibility,uv_index,cloud_cover&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=Europe/Istanbul`
      )
      const data = await res.json()

      setTemp(Math.round(data.current.temperature_2m))
      setFeels(Math.round(data.current.apparent_temperature))
      setHumidity(data.current.relative_humidity_2m)
      setWind(Math.round(data.current.wind_speed_10m))
      setWeatherCode(data.current.weathercode)
      setPressure(Math.round(data.current.pressure_msl))
      setCloudCover(data.current.cloud_cover)
      setPrecipitation(data.current.precipitation)

      const nowHour = new Date().getHours()
      const startIndex = data.hourly.time.findIndex(
        t => Number(t.slice(11, 13)) === nowHour
      )

      const hourly = data.hourly.time
        .slice(startIndex, startIndex + 24)
        .map((t, i) => ({
          time: t.slice(11, 16),
          temp: Math.round(data.hourly.temperature_2m[startIndex + i]),
          code: data.hourly.weathercode[startIndex + i],
          precipitation: data.hourly.precipitation_probability[startIndex + i],
          wind: Math.round(data.hourly.wind_speed_10m[startIndex + i]),
          humidity: data.hourly.relative_humidity_2m[startIndex + i],
          visibility: data.hourly.visibility[startIndex + i] / 1000,
          uv: data.hourly.uv_index[startIndex + i],
          clouds: data.hourly.cloud_cover[startIndex + i]
        }))

      setHours(hourly)
      setHourlyDetails(hourly)

      setUvIndex(Math.round(data.daily.uv_index_max[0]))

      const daily = data.daily.time.map((d, i) => ({
        name: getDayName(d),
        date: d,
        min: Math.round(data.daily.temperature_2m_min[i]),
        max: Math.round(data.daily.temperature_2m_max[i]),
        code: data.daily.weathercode[i],
        precipitation: data.daily.precipitation_sum[i],
        precipitationProb: data.daily.precipitation_probability_max[i],
        windMax: Math.round(data.daily.wind_speed_10m_max[i]),
        uvIndex: Math.round(data.daily.uv_index_max[i])
      }))

      setDays(daily)
      setLoading(false)
    } catch (error) {
      console.error('Hava durumu alinamadi:', error)
      setLoading(false)
      Alert.alert('Hata', 'Hava durumu bilgileri alinamadi. Lutfen tekrar deneyin.')
    }
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    await fetchWeather()
    setRefreshing(false)
  }, [city])

  const openDetail = day => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setDetailDay(day)
    Animated.spring(sheetY, {
      toValue: height * 0.1,
      friction: 8,
      tension: 65,
      useNativeDriver: false
    }).start()
  }

  const closeDetail = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    Animated.timing(sheetY, {
      toValue: height,
      duration: 300,
      useNativeDriver: false
    }).start()
  }

  const toggleFavorite = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    setFavorites(prev =>
      prev.includes(city.name)
        ? prev.filter(c => c !== city.name)
        : [...prev, city.name]
    )
  }

  const selectCity = (c) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setCity(c)
    setMenuVisible(false)
  }

  const todayScore = useMemo(
    () => calculateComfortScore(temp, wind, humidity, pressure),
    [temp, wind, humidity, pressure]
  )

  const activities = useMemo(
    () => getActivitySuggestions(temp, wind, humidity, weatherCode, uvIndex),
    [temp, wind, humidity, weatherCode, uvIndex]
  )

  const clothingSuggestions = useMemo(
    () => getClothingSuggestions(temp, wind, humidity, weatherCode),
    [temp, wind, humidity, weatherCode]
  )

  const gradientColors = useMemo(() => {
    const currentHour = new Date().getHours()
    const isNight = currentHour < 6 || currentHour > 19
    return getWeatherGradient(weatherCode, temp, isNight)
  }, [weatherCode, temp])

  const filteredCities = useMemo(() => {
    if (!searchQuery) return cities
    return cities.filter(c =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [searchQuery])

  const chartData = useMemo(() => {
    if (hours.length === 0) return null
    return {
      labels: hours.filter((_, i) => i % 3 === 0).map(h => h.time),
      datasets: [{
        data: hours.filter((_, i) => i % 3 === 0).map(h => h.temp)
      }]
    }
  }, [hours])

  const sunTimes = useMemo(() => getSunTimes(city.lat), [city])
  const airQuality = useMemo(() => getAirQualityText(todayScore), [todayScore])

  if (loading && !temp) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Hava durumu yukleniyor...</Text>
        </View>
      </LinearGradient>
    )
  }

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      <Animated.View
        style={[
          styles.overlay,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setMenuVisible(true)
            }}
          >
            <FontAwesome5 name="bars" size={20} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.cityHeader}>{city.name}</Text>
            <Text style={styles.countryText}>{getFullDate(new Date())}</Text>
          </View>

          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setSettingsVisible(true)
            }}
          >
            <FontAwesome5 name="cog" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#fff"
              colors={['#fff']}
            />
          }
        >
          <View style={styles.mainCard}>
            <View style={styles.favoriteContainer}>
              <TouchableOpacity onPress={toggleFavorite} style={styles.favoriteBtn}>
                <FontAwesome5
                  name="star"
                  size={24}
                  color={favorites.includes(city.name) ? '#FFD700' : '#fff'}
                  solid={favorites.includes(city.name)}
                />
              </TouchableOpacity>
            </View>

            <FontAwesome5
              name={iconByCode(weatherCode)}
              size={90}
              color="#fff"
              style={styles.mainIcon}
            />

            <Text style={styles.temp}>{temp}°</Text>
            <Text style={styles.weatherDesc}>{weatherDescriptions[weatherCode]}</Text>
            <Text style={styles.summary}>{comfortText(todayScore)}</Text>

            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <FontAwesome5 name="thermometer-half" size={24} color="#4fc3f7" />
                <Text style={styles.statValue}>{feels}°</Text>
                <Text style={styles.statLabel}>Hissedilen</Text>
              </View>
              <View style={styles.statBox}>
                <FontAwesome5 name="tint" size={24} color="#64b5f6" />
                <Text style={styles.statValue}>{humidity}%</Text>
                <Text style={styles.statLabel}>Nem</Text>
              </View>
              <View style={styles.statBox}>
                <FontAwesome5 name="wind" size={24} color="#81c784" />
                <Text style={styles.statValue}>{wind}</Text>
                <Text style={styles.statLabel}>km/s</Text>
              </View>
              <View style={styles.statBox}>
                <FontAwesome5 name="chart-line" size={24} color="#ffb74d" />
                <Text style={styles.statValue}>{todayScore}</Text>
                <Text style={styles.statLabel}>Konfor</Text>
              </View>
            </View>

            <View style={styles.additionalStats}>
              <View style={styles.additionalStatRow}>
                <View style={styles.additionalStatItem}>
                  <FontAwesome5 name="compress-arrows-alt" size={18} color="#90caf9" />
                  <Text style={styles.additionalStatText}>{pressure} hPa</Text>
                </View>
                <View style={styles.additionalStatItem}>
                  <FontAwesome5 name="sun" size={18} color="#ffeb3b" />
                  <Text style={styles.additionalStatText}>UV: {uvIndex}</Text>
                </View>
              </View>
              <View style={styles.additionalStatRow}>
                <View style={styles.additionalStatItem}>
                  <FontAwesome5 name="cloud" size={18} color="#b0bec5" />
                  <Text style={styles.additionalStatText}>{cloudCover}% Bulut</Text>
                </View>
                <View style={styles.additionalStatItem}>
                  <FontAwesome5 name="eye" size={18} color="#81c784" />
                  <Text style={styles.additionalStatText}>{visibility} km</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Gunes Saatleri</Text>
            <View style={styles.sunTimesContainer}>
              <View style={styles.sunTimeItem}>
                <FontAwesome5 name="sun" size={32} color="#FDB813" />
                <Text style={styles.sunTimeLabel}>Gun Dogusu</Text>
                <Text style={styles.sunTimeValue}>{sunTimes.sunrise}</Text>
              </View>
              <View style={styles.sunDivider} />
              <View style={styles.sunTimeItem}>
                <FontAwesome5 name="moon" size={32} color="#FF6B6B" />
                <Text style={styles.sunTimeLabel}>Gun Batimi</Text>
                <Text style={styles.sunTimeValue}>{sunTimes.sunset}</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Hava Kalitesi</Text>
            <View style={styles.airQualityContainer}>
              <View style={[styles.airQualityBadge, { backgroundColor: airQuality.color }]}>
                <Text style={styles.airQualityText}>{airQuality.text}</Text>
              </View>
              <Text style={styles.airQualityScore}>{todayScore}/100</Text>
            </View>
            <View style={styles.airQualityBar}>
              <View
                style={[
                  styles.airQualityBarFill,
                  { width: `${todayScore}%`, backgroundColor: airQuality.color }
                ]}
              />
            </View>
            <Text style={styles.airQualityDesc}>
              {todayScore >= 70
                ? 'Hava kalitesi dis mekan aktiviteleri icin uygundur'
                : 'Hassas gruplar dikkatli olmalidir'}
            </Text>
          </View>

          {chartData && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sicaklik Grafigi</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <LineChart
                  data={chartData}
                  width={width - 60}
                  height={200}
                  chartConfig={{
                    backgroundColor: 'transparent',
                    backgroundGradientFrom: 'rgba(0,0,0,0.1)',
                    backgroundGradientTo: 'rgba(0,0,0,0.1)',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(79, 195, 247, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                    style: { borderRadius: 16 },
                    propsForDots: {
                      r: '6',
                      strokeWidth: '2',
                      stroke: '#4fc3f7'
                    }
                  }}
                  bezier
                  style={styles.chart}
                />
              </ScrollView>
            </View>
          )}

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, selectedTab === 'hourly' && styles.tabActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                setSelectedTab('hourly')
              }}
            >
              <FontAwesome5
                name="clock"
                size={16}
                color={selectedTab === 'hourly' ? '#fff' : '#bbb'}
              />
              <Text style={[styles.tabText, selectedTab === 'hourly' && styles.tabTextActive]}>
                Saatlik
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, selectedTab === 'weekly' && styles.tabActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                setSelectedTab('weekly')
              }}
            >
              <FontAwesome5
                name="calendar"
                size={16}
                color={selectedTab === 'weekly' ? '#fff' : '#bbb'}
              />
              <Text style={[styles.tabText, selectedTab === 'weekly' && styles.tabTextActive]}>
                Haftalik
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, selectedTab === 'activities' && styles.tabActive]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                setSelectedTab('activities')
              }}
            >
              <FontAwesome5
                name="lightbulb"
                size={16}
                color={selectedTab === 'activities' ? '#fff' : '#bbb'}
              />
              <Text style={[styles.tabText, selectedTab === 'activities' && styles.tabTextActive]}>
                Oneriler
              </Text>
            </TouchableOpacity>
          </View>

          {selectedTab === 'hourly' && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>24 Saatlik Detayli Tahmin</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {hours.map((h, i) => (
                  <View key={i} style={styles.hourBox}>
                    <Text style={styles.hourTime}>{h.time}</Text>
                    <FontAwesome5
                      name={iconByCode(h.code)}
                      size={28}
                      color="#4fc3f7"
                      style={{ marginVertical: 8 }}
                    />
                    <Text style={styles.hourTemp}>{h.temp}°</Text>

                    <View style={styles.hourDetailRow}>
                      <FontAwesome5 name="tint" size={12} color="#64b5f6" />
                      <Text style={styles.hourDetailText}>{h.precipitation}%</Text>
                    </View>

                    <View style={styles.hourDetailRow}>
                      <FontAwesome5 name="wind" size={12} color="#81c784" />
                      <Text style={styles.hourDetailText}>{h.wind} km/s</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {selectedTab === 'weekly' && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>7 Gunluk Detayli Tahmin</Text>
              {days.map((d, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.dayRow}
                  onPress={() => openDetail(d)}
                  activeOpacity={0.7}
                >
                  <View style={styles.dayLeft}>
                    <FontAwesome5
                      name={iconByCode(d.code)}
                      size={32}
                      color="#4fc3f7"
                    />
                    <View style={styles.dayInfo}>
                      <Text style={styles.dayName}>{d.name}</Text>
                      <Text style={styles.dayDate}>
                        {new Date(d.date).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'short'
                        })}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.dayRight}>
                    <Text style={styles.dayMinTemp}>{d.min}°</Text>
                    <View style={styles.tempBar}>
                      <View
                        style={[
                          styles.tempBarFill,
                          { width: `${Math.min(100, ((d.max - d.min) / 25) * 100)}%` }
                        ]}
                      />
                    </View>
                    <Text style={styles.dayMaxTemp}>{d.max}°</Text>
                  </View>

                  {d.precipitationProb > 30 && (
                    <View style={styles.precipitationBadge}>
                      <FontAwesome5 name="tint" size={10} color="#fff" />
                      <Text style={styles.precipitationText}>{d.precipitationProb}%</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {selectedTab === 'activities' && (
            <>
              {activities.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Aktivite Onerileri</Text>
                  {activities.map((activity, i) => (
                    <View key={i} style={styles.activityRow}>
                      <View style={[styles.activityIcon, { backgroundColor: activity.color + '20' }]}>
                        <FontAwesome5 name={activity.icon} size={20} color={activity.color} />
                      </View>
                      <Text style={styles.activityText}>{activity.text}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Giysi Onerileri</Text>
                {clothingSuggestions.map((clothing, i) => (
                  <View key={i} style={styles.activityRow}>
                    <View style={[styles.activityIcon, { backgroundColor: clothing.color + '20' }]}>
                      <FontAwesome5 name={clothing.icon} size={20} color={clothing.color} />
                    </View>
                    <Text style={styles.activityText}>{clothing.text}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Saglik Onerileri</Text>
                <View style={styles.healthTip}>
                  <FontAwesome5 name="heartbeat" size={20} color="#e91e63" />
                  <Text style={styles.healthTipText}>
                    {humidity > 70
                      ? 'Yuksek nem nedeniyle bol su icin'
                      : temp > 30
                      ? 'Sicak hava nedeniyle sivi alimini artirin'
                      : temp < 5
                      ? 'Soguk hava nedeniyle isinmaya dikkat edin'
                      : 'Ideal hava kosullari, aktif olmak icin harika!'}
                  </Text>
                </View>

                {uvIndex > 5 && (
                  <View style={styles.healthTip}>
                    <FontAwesome5 name="sun" size={20} color="#ffc107" />
                    <Text style={styles.healthTipText}>
                      UV indeksi yuksek! SPF 30+ gunes kremi kullanin
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}

          {(wind > 30 || temp > 35 || temp < -5) && (
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <FontAwesome5 name="exclamation-triangle" size={24} color="#ff5722" />
                <Text style={styles.alertTitle}>Hava Durumu Uyarisi</Text>
              </View>
              <Text style={styles.alertText}>
                {wind > 30 && 'Kuvvetli ruzgar bekleniyor\n'}
                {temp > 35 && 'Asiri sicak hava uyarisi\n'}
                {temp < -5 && 'Dondurucu soguk uyarisi'}
              </Text>
            </View>
          )}
        </ScrollView>

        <Modal visible={menuVisible} transparent animationType="slide">
          <View style={styles.modalBg}>
            <View style={styles.modal}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sehir Secin</Text>
                <TouchableOpacity onPress={() => setMenuVisible(false)}>
                  <FontAwesome5 name="times" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              <View style={styles.searchContainer}>
                <FontAwesome5 name="search" size={16} color="#999" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Sehir ara..."
                  placeholderTextColor="#999"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <FontAwesome5 name="times-circle" size={16} color="#999" />
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {filteredCities.map((c, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.cityItem,
                      c.name === city.name && styles.cityItemActive
                    ]}
                    onPress={() => selectCity(c)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.cityItemLeft}>
                      <FontAwesome5 name="map-marker-alt" size={16} color="#4fc3f7" />
                      <Text style={styles.cityText}>{c.name}</Text>
                    </View>
                    {favorites.includes(c.name) && (
                      <FontAwesome5 name="star" size={16} color="#FFD700" solid />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setMenuVisible(false)}
              >
                <Text style={styles.closeModalText}>Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={settingsVisible} transparent animationType="fade">
          <View style={styles.modalBg}>
            <View style={styles.modal}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Ayarlar</Text>
                <TouchableOpacity onPress={() => setSettingsVisible(false)}>
                  <FontAwesome5 name="times" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.settingSection}>
                  <Text style={styles.settingSectionTitle}>Birimler</Text>

                  <View style={styles.settingItem}>
                    <Text style={styles.settingLabel}>Sicaklik</Text>
                    <View style={styles.settingButtons}>
                      <TouchableOpacity
                        style={[
                          styles.settingBtn,
                          units.temp === 'C' && styles.settingBtnActive
                        ]}
                        onPress={() => setUnits({ ...units, temp: 'C' })}
                      >
                        <Text style={[
                          styles.settingBtnText,
                          units.temp === 'C' && styles.settingBtnTextActive
                        ]}>C</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.settingBtn,
                          units.temp === 'F' && styles.settingBtnActive
                        ]}
                        onPress={() => setUnits({ ...units, temp: 'F' })}
                      >
                        <Text style={[
                          styles.settingBtnText,
                          units.temp === 'F' && styles.settingBtnTextActive
                        ]}>F</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={styles.settingSection}>
                  <Text style={styles.settingSectionTitle}>Bildirimler</Text>

                  <View style={styles.settingItem}>
                    <Text style={styles.settingLabel}>Hava durumu bildirimleri</Text>
                    <TouchableOpacity
                      style={[
                        styles.switch,
                        notifications && styles.switchActive
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                        setNotifications(!notifications)
                      }}
                    >
                      <View style={[
                        styles.switchThumb,
                        notifications && styles.switchThumbActive
                      ]} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.settingSection}>
                  <Text style={styles.settingSectionTitle}>Hakkinda</Text>
                  <Text style={styles.aboutText}>
                    Hava Durumu v2.0{'\n'}
                    2025 Tum haklari saklidir{'\n\n'}
                    Veri kaynagi: Open-Meteo
                  </Text>
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.closeModalBtn}
                onPress={() => setSettingsVisible(false)}
              >
                <Text style={styles.closeModalText}>Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Animated.View style={[styles.sheet, { top: sheetY }]}>
          {detailDay && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHandle}>
                <View style={styles.sheetHandleBar} />
              </View>

              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{detailDay.name}</Text>
                <Text style={styles.sheetDate}>{getFullDate(detailDay.date)}</Text>
                <FontAwesome5
                  name={iconByCode(detailDay.code)}
                  size={56}
                  color="#4fc3f7"
                  style={{ marginVertical: 20 }}
                />
                <Text style={styles.sheetWeatherDesc}>
                  {weatherDescriptions[detailDay.code]}
                </Text>
                <Text style={styles.sheetTemp}>
                  {detailDay.min} / {detailDay.max}
                </Text>
              </View>

              <View style={styles.detailStatsGrid}>
                <View style={styles.detailStatBox}>
                  <FontAwesome5 name="tint" size={24} color="#64b5f6" />
                  <Text style={styles.detailStatValue}>{detailDay.precipitationProb}%</Text>
                  <Text style={styles.detailStatLabel}>Yagis Ihtimali</Text>
                </View>
                <View style={styles.detailStatBox}>
                  <FontAwesome5 name="wind" size={24} color="#81c784" />
                  <Text style={styles.detailStatValue}>{detailDay.windMax}</Text>
                  <Text style={styles.detailStatLabel}>Maks. Ruzgar</Text>
                </View>
                <View style={styles.detailStatBox}>
                  <FontAwesome5 name="sun" size={24} color="#ffb74d" />
                  <Text style={styles.detailStatValue}>{detailDay.uvIndex}</Text>
                  <Text style={styles.detailStatLabel}>UV Indeksi</Text>
                </View>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Sicaklik Analizi</Text>
                <Text style={styles.detailText}>
                  {tempTrendText(detailDay.max - detailDay.min)}
                </Text>
                <View style={styles.tempRangeBar}>
                  <Text style={styles.tempRangeText}>Min</Text>
                  <View style={styles.tempRangeTrack}>
                    <View style={[
                      styles.tempRangeProgress,
                      { width: `${((detailDay.max - detailDay.min) / 40) * 100}%` }
                    ]} />
                  </View>
                  <Text style={styles.tempRangeText}>Maks</Text>
                </View>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Ruzgar Analizi</Text>
                <Text style={styles.detailText}>{windEffectText(detailDay.windMax)}</Text>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Nem ve Yagis</Text>
                <Text style={styles.detailText}>
                  {detailDay.precipitation > 0
                    ? `Tahmini yagis miktari: ${detailDay.precipitation} mm`
                    : 'Yagis beklenmemektedir'}
                </Text>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>UV Korumasi</Text>
                <View style={[styles.uvBadge, { backgroundColor: getUVIndexText(detailDay.uvIndex).color }]}>
                  <Text style={styles.uvBadgeText}>{getUVIndexText(detailDay.uvIndex).text}</Text>
                </View>
                <Text style={styles.detailText}>
                  {detailDay.uvIndex > 7
                    ? 'Gunes kremi ve koruyucu giysi sart'
                    : detailDay.uvIndex > 5
                    ? 'Gunes kremi kullanilmasi onerilir'
                    : 'UV seviyesi dusuk, normal onlemler yeterli'}
                </Text>
              </View>

              <View style={styles.detailCard}>
                <Text style={styles.detailTitle}>Dis Mekan Uygunlugu</Text>
                <Text style={styles.detailText}>
                  {calculateComfortScore(detailDay.max, detailDay.windMax, humidity) > 70
                    ? 'Uzun sureli dis mekan aktiviteleri icin uygun'
                    : calculateComfortScore(detailDay.max, detailDay.windMax, humidity) > 50
                    ? 'Kisa sureli dis mekan aktiviteleri onerilir'
                    : 'Dis mekan aktiviteleri onerilmez, ic mekanda kalin'}
                </Text>
              </View>

              <TouchableOpacity onPress={closeDetail} style={styles.closeBtn}>
                <Text style={styles.closeText}>Kapat</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </Animated.View>

        <StatusBar style="light" />
      </Animated.View>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 15,
    backgroundColor: 'rgba(0,0,0,0.3)'
  },
  headerBtn: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5
  },
  headerCenter: { alignItems: 'center', flex: 1 },
  cityHeader: {
    fontSize: 26,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5
  },
  countryText: {
    fontSize: 13,
    color: '#e0e0e0',
    marginTop: 4,
    fontWeight: '500'
  },
  scroll: { padding: 20, paddingBottom: 40 },
  mainCard: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 30,
    padding: 30,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8
  },
  favoriteContainer: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 10
  },
  favoriteBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  mainIcon: { marginBottom: 15 },
  temp: {
    fontSize: 90,
    color: '#fff',
    fontWeight: '200',
    marginBottom: 5,
    letterSpacing: -2
  },
  weatherDesc: {
    color: '#e0e0e0',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8
  },
  summary: {
    color: '#ccc',
    fontSize: 16,
    marginBottom: 25,
    textAlign: 'center'
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 15
  },
  statBox: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    padding: 15,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  statValue: {
    fontSize: 26,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 8
  },
  statLabel: {
    fontSize: 12,
    color: '#ccc',
    marginTop: 4,
    fontWeight: '500'
  },
  additionalStats: {
    width: '100%',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)'
  },
  additionalStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10
  },
  additionalStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  additionalStatText: {
    color: '#e0e0e0',
    fontSize: 14,
    fontWeight: '500'
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 20,
    padding: 5,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 15,
    gap: 6
  },
  tabActive: {
    backgroundColor: 'rgba(255,255,255,0.25)'
  },
  tabText: {
    color: '#bbb',
    fontSize: 14,
    fontWeight: '500'
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: 'bold'
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 25,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5
  },
  cardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15
  },
  sunTimesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center'
  },
  sunTimeItem: {
    alignItems: 'center',
    flex: 1
  },
  sunDivider: {
    width: 2,
    height: 60,
    backgroundColor: 'rgba(255,255,255,0.2)'
  },
  sunTimeLabel: {
    color: '#ccc',
    fontSize: 14,
    marginTop: 10,
    fontWeight: '500'
  },
  sunTimeValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5
  },
  airQualityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  airQualityBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20
  },
  airQualityText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  airQualityScore: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold'
  },
  airQualityBar: {
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10
  },
  airQualityBarFill: {
    height: '100%',
    borderRadius: 5
  },
  airQualityDesc: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20
  },
  chart: {
    borderRadius: 16,
    marginVertical: 8
  },
  hourBox: {
    width: 90,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    padding: 15,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  hourTime: {
    color: '#ccc',
    fontSize: 13,
    marginBottom: 5,
    fontWeight: '600'
  },
  hourTemp: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 5
  },
  hourDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8
  },
  hourDetailText: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '500'
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 15,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  dayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    flex: 1
  },
  dayInfo: {
    gap: 4
  },
  dayName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'capitalize'
  },
  dayDate: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '500'
  },
  dayRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  dayMinTemp: {
    color: '#81c784',
    fontSize: 15,
    width: 35,
    fontWeight: '600'
  },
  tempBar: {
    width: 60,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden'
  },
  tempBarFill: {
    height: '100%',
    backgroundColor: '#4fc3f7',
    borderRadius: 3
  },
  dayMaxTemp: {
    color: '#ffb74d',
    fontSize: 15,
    width: 35,
    textAlign: 'right',
    fontWeight: 'bold'
  },
  precipitationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(33, 150, 243, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4
  },
  precipitationText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold'
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  activityIcon: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center'
  },
  activityText: {
    color: '#fff',
    fontSize: 15,
    flex: 1,
    fontWeight: '500'
  },
  healthTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#e91e63'
  },
  healthTipText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
    lineHeight: 20
  },
  alertCard: {
    backgroundColor: 'rgba(255, 87, 34, 0.2)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#ff5722'
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12
  },
  alertTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold'
  },
  alertText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 24
  },
  modalBg: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.7)'
  },
  modal: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 25,
    maxHeight: height * 0.8,
    paddingBottom: Platform.OS === 'ios' ? 40 : 25
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold'
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  searchIcon: {
    marginRight: 10
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 12,
    fontWeight: '500'
  },
  cityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 15,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  cityItemActive: {
    backgroundColor: 'rgba(79,195,247,0.2)',
    borderWidth: 2,
    borderColor: '#4fc3f7'
  },
  cityItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  cityText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '500'
  },
  closeModalBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 15,
    padding: 18,
    marginTop: 15,
    alignItems: 'center'
  },
  closeModalText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  settingSection: {
    marginBottom: 25
  },
  settingSectionTitle: {
    color: '#4fc3f7',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    marginBottom: 10
  },
  settingLabel: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500'
  },
  settingButtons: {
    flexDirection: 'row',
    gap: 10
  },
  settingBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  settingBtnActive: {
    backgroundColor: '#4fc3f7',
    borderColor: '#4fc3f7'
  },
  settingBtnText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600'
  },
  settingBtnTextActive: {
    color: '#fff'
  },
  switch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 2,
    justifyContent: 'center'
  },
  switchActive: {
    backgroundColor: '#4caf50'
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3
  },
  switchThumbActive: {
    transform: [{ translateX: 22 }]
  },
  aboutText: {
    color: '#aaa',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: height * 0.9,
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8
  },
  sheetHandle: {
    alignItems: 'center',
    marginBottom: 15
  },
  sheetHandleBar: {
    width: 40,
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 3
  },
  sheetHeader: {
    alignItems: 'center',
    marginBottom: 20
  },
  sheetTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    textTransform: 'capitalize'
  },
  sheetDate: {
    color: '#aaa',
    fontSize: 14,
    marginTop: 5,
    fontWeight: '500'
  },
  sheetWeatherDesc: {
    color: '#4fc3f7',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 10
  },
  sheetTemp: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 5
  },
  detailStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  detailStatBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  detailStatValue: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 8
  },
  detailStatLabel: {
    fontSize: 11,
    color: '#ccc',
    marginTop: 4,
    textAlign: 'center'
  },
  detailCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#4fc3f7'
  },
  detailTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10
  },
  detailText: {
    color: '#ccc',
    fontSize: 15,
    lineHeight: 22
  },
  tempRangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 10
  },
  tempRangeText: {
    color: '#aaa',
    fontSize: 12,
    fontWeight: '600'
  },
  tempRangeTrack: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    overflow: 'hidden'
  },
  tempRangeProgress: {
    height: '100%',
    backgroundColor: '#4fc3f7',
    borderRadius: 4
  },
  uvBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 10
  },
  uvBadgeText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold'
  },
  closeBtn: {
    marginTop: 20,
    marginBottom: 30,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  closeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  }
})