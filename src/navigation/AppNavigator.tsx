import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, useFocusEffect, useNavigationContainerRef, type ParamListBase } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useRecipes } from '../context/RecipeContext';
import AuthScreen from '../screens/AuthScreen';
import DetailScreen from '../screens/DetailScreen';
import FavouritesScreen from '../screens/FavouritesScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import MealPrepScreen from '../screens/MealPrepScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import PickRecipeScreen from '../screens/PickRecipeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RapidasScreen from '../screens/RapidasScreen';
import ResultsScreen from '../screens/ResultsScreen';
import ShoppingListScreen from '../screens/ShoppingListScreen';
import VerifyCodeScreen from '../screens/VerifyCodeScreen';
import {
  AuthStackParamList,
  FavouritesStackParamList,
  HomeStackParamList,
  MealPrepStackParamList,
  RapidasStackParamList,
  TabParamList,
} from './types';

// ── Auth Stack ─────────────────────────────────────────────────────────────────
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Onboarding" component={OnboardingScreen} />
      <AuthStack.Screen name="Auth" component={AuthScreen} />
      <AuthStack.Screen name="VerifyCode" component={VerifyCodeScreen} />
      <AuthStack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </AuthStack.Navigator>
  );
}

// ── Home Stack ─────────────────────────────────────────────────────────────────
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="Results" component={ResultsScreen} />
      <HomeStack.Screen
        name="Detail"
        component={DetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
      <HomeStack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </HomeStack.Navigator>
  );
}

// ── Rápidas Stack ──────────────────────────────────────────────────────────────
const RapidasStack = createNativeStackNavigator<RapidasStackParamList>();
function RapidasNavigator() {
  return (
    <RapidasStack.Navigator screenOptions={{ headerShown: false }}>
      <RapidasStack.Screen name="Rapidas" component={RapidasScreen} />
      <RapidasStack.Screen
        name="Detail"
        component={DetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </RapidasStack.Navigator>
  );
}

// ── Meal Prep Stack ────────────────────────────────────────────────────────────
const MealPrepStack = createNativeStackNavigator<MealPrepStackParamList>();
function MealPrepNavigator() {
  return (
    <MealPrepStack.Navigator screenOptions={{ headerShown: false }}>
      <MealPrepStack.Screen name="MealPrep" component={MealPrepScreen} />
      <MealPrepStack.Screen name="PickRecipe" component={PickRecipeScreen} />
      <MealPrepStack.Screen name="ShoppingList" component={ShoppingListScreen} />
      <MealPrepStack.Screen
        name="Detail"
        component={DetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </MealPrepStack.Navigator>
  );
}

// ── Favourites Stack ───────────────────────────────────────────────────────────
const FavStack = createNativeStackNavigator<FavouritesStackParamList>();
function FavouritesNavigator() {
  return (
    <FavStack.Navigator screenOptions={{ headerShown: false }}>
      <FavStack.Screen name="Favourites" component={FavouritesScreen} />
      <FavStack.Screen
        name="Detail"
        component={DetailScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </FavStack.Navigator>
  );
}

// ── Fade wrapper for tab transitions ──────────────────────────────────────────
function FadeScreen({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }, [opacity]),
  );

  return (
    <Animated.View style={{ flex: 1, opacity }}>
      {children}
    </Animated.View>
  );
}

// ── Bottom Tabs ────────────────────────────────────────────────────────────────
const Tab = createBottomTabNavigator<TabParamList>();
function TabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.t3,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 1,
          borderTopColor: '#F0F0F0',
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          height: Platform.OS === 'ios' ? 82 : 64,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<keyof TabParamList, keyof typeof Ionicons.glyphMap> = {
            HomeTab: 'home',
            RapidasTab: 'flash',
            MealPrepTab: 'calendar',
            FavouritesTab: 'heart',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" options={{ tabBarLabel: 'Início' }}>
        {() => <FadeScreen><HomeNavigator /></FadeScreen>}
      </Tab.Screen>
      <Tab.Screen name="RapidasTab" options={{ tabBarLabel: 'Rápidas' }}>
        {() => <FadeScreen><RapidasNavigator /></FadeScreen>}
      </Tab.Screen>
      <Tab.Screen name="MealPrepTab" options={{ tabBarLabel: 'Meal Prep' }}>
        {() => <FadeScreen><MealPrepNavigator /></FadeScreen>}
      </Tab.Screen>
      <Tab.Screen name="FavouritesTab" options={{ tabBarLabel: 'Favoritos' }}>
        {() => <FadeScreen><FavouritesNavigator /></FadeScreen>}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

// ── Surprise FAB ───────────────────────────────────────────────────────────────
function SurpriseFAB({ navigationRef }: { navigationRef: any }) {
  const { surprise } = useRecipes();
  const [loading, setLoading] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;

  async function handlePress() {
    if (loading) return;

    Animated.parallel([
      Animated.sequence([
        Animated.spring(scale, { toValue: 0.85, speed: 50, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 20, useNativeDriver: true }),
      ]),
      Animated.timing(spin, { toValue: 1, duration: 420, useNativeDriver: true }),
    ]).start(() => spin.setValue(0));

    setLoading(true);
    const meal = await surprise();
    setLoading(false);

    if (meal) {
      navigationRef.navigate('HomeTab', {
        screen: 'Detail',
        params: { id: meal.idMeal, title: meal.strMeal },
      });
    }
  }

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View style={[fabStyles.fab, { transform: [{ scale }, { rotate }] }]}>
      <Pressable onPress={handlePress} style={fabStyles.inner} disabled={loading}>
        {loading
          ? <ActivityIndicator color={Colors.white} size="small" />
          : <Text style={fabStyles.icon}>🎲</Text>
        }
      </Pressable>
    </Animated.View>
  );
}

const fabStyles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 100 : 76,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  inner: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 22 },
});

// Screens where a random recipe would get in the way.
const NO_FAB = ['Detail', 'Profile', 'PickRecipe', 'ShoppingList'];

// ── Root ───────────────────────────────────────────────────────────────────────
export default function RootNavigator() {
  const { session, isLoading } = useAuth();
  const navigationRef = useNavigationContainerRef<ParamListBase>();
  const [currentRoute, setCurrentRoute] = useState<string | undefined>();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.bg }}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  const showFAB = session && !NO_FAB.includes(currentRoute ?? '');

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer
        ref={navigationRef}
        onStateChange={() => setCurrentRoute(navigationRef.getCurrentRoute()?.name)}
      >
        {session ? <TabNavigator /> : <AuthNavigator />}
      </NavigationContainer>
      {showFAB && <SurpriseFAB navigationRef={navigationRef} />}
    </View>
  );
}
